#!/bin/sh

# Turns the environment variables into nginx configuration before nginx starts (run by the image's entrypoint).
# HURKA_TLACIC_URL = Tlačič that nginx passes /api on to (default: empty, users enter the address in the app)
# HURKA_TLACIC_USERNAME and HURKA_TLACIC_PASSWORD, or HURKA_TLACIC_TOKEN
#                  = login that nginx adds to those requests (default: empty, users log in in the app)
# HURKA_TLACIC_PASSWORD_FILE = file with the password, instead of HURKA_TLACIC_PASSWORD
# HURKA_TLACIC_ORIGINS = space-separated exact origins the app may call besides its own
#                        (default: any origin, or none with HURKA_TLACIC_URL)

set -euf

# nginx keeps its pid and temporary files in /tmp too, so this also works for any user and with a read-only root file system
http_conf=/tmp/hurka-http.conf
api_conf=/tmp/hurka-api.conf
fail() { echo "hurka-config: $*" >&2; exit 1; }

url=${HURKA_TLACIC_URL:-}
username=${HURKA_TLACIC_USERNAME:-}
password=${HURKA_TLACIC_PASSWORD:-}
password_file=${HURKA_TLACIC_PASSWORD_FILE:-}
token=${HURKA_TLACIC_TOKEN:-}
newline='
'

is_origin() {
    case $1 in *"$newline"*) return 1 ;; esac
    printf '%s\n' "$1" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'
}

if [ -n "$url" ] && ! is_origin "$url"; then
    fail "invalid HURKA_TLACIC_URL (expected scheme://host[:port], no credentials, path, trailing slash or IPv6 address)"
fi

if [ -n "$password_file" ]; then
    [ -z "$password" ] || fail "set either HURKA_TLACIC_PASSWORD or HURKA_TLACIC_PASSWORD_FILE"
    password=$(cat -- "$password_file") || fail "cannot read HURKA_TLACIC_PASSWORD_FILE"
    [ -n "$password" ] || fail "HURKA_TLACIC_PASSWORD_FILE is empty"
fi

authorization=""
if [ -n "$username$password" ]; then
    [ -z "$token" ] || fail "set either HURKA_TLACIC_TOKEN, or HURKA_TLACIC_USERNAME and HURKA_TLACIC_PASSWORD"
    [ -n "$username" ] && [ -n "$password" ] || fail "HURKA_TLACIC_USERNAME and HURKA_TLACIC_PASSWORD must be set together"
    case $username in *:*) fail "HURKA_TLACIC_USERNAME cannot contain a colon" ;; esac
    case $username$password in *[[:cntrl:]]*) fail "HURKA_TLACIC_USERNAME and HURKA_TLACIC_PASSWORD cannot contain control characters" ;; esac
    authorization="Basic $(printf '%s:%s' "$username" "$password" | base64 | tr -d '\n')"
elif [ -n "$token" ]; then
    case $token in *[!A-Za-z0-9._~+/=-]*) fail "HURKA_TLACIC_TOKEN can only contain letters, digits and the characters - . _ ~ + / =" ;; esac
    authorization="Bearer $token"
fi

[ "${#authorization}" -le 4000 ] || fail "the login is too long"
[ -z "$authorization" ] || [ -n "$url" ] || fail "a login needs HURKA_TLACIC_URL to be set too"

if [ -z "$url" ]; then
    connection=custom
elif [ -z "$authorization" ]; then
    connection="login:$(printf '%s' "$url" | sha256sum | cut -c 1-16)"
else
    connection=fixed
fi

sources=""
for origin in ${HURKA_TLACIC_ORIGINS:-}; do
    is_origin "$origin" ||
        fail "invalid origin '$origin' in HURKA_TLACIC_ORIGINS (expected scheme://host[:port], no path, trailing slash or IPv6 address)"
    sources="$sources $origin"
done

if [ -n "$sources" ] || [ -n "$url" ]; then
    sources="'self'$sources"
else
    sources="*"
fi

umask 077

cat > "$http_conf" <<CONF
map "" \$hurka_connect_src {
    default "$sources";
}
map "" \$hurka_connection {
    default "$connection";
}
CONF

case $url in
    https://*) host="\$proxy_host" ;;
    *) host="\$host" ;;
esac

{
    if [ -n "$url" ]; then
        cat <<CONF
location /api/ {
    proxy_pass $url;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $host;
    proxy_hide_header WWW-Authenticate; # the app asks for the login, not the browser
    proxy_ssl_server_name on;
    proxy_ssl_verify on;
    proxy_ssl_verify_depth 4;
    proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
    proxy_request_buffering off;
    proxy_read_timeout 90s;
    client_max_body_size 64m;
CONF
        if [ -n "$authorization" ]; then
            echo "    proxy_set_header Authorization \"$authorization\";"
            echo "    proxy_set_header Origin \"\";"
        fi
        echo "}"
    fi
} > "$api_conf"

echo "hurka-config: connection $connection${url:+, /api passed on to $url}"
echo "hurka-config: connect-src $sources"
