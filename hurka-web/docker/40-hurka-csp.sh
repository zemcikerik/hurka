#!/bin/sh

# Turns HURKA_TLACIC_ORIGINS into the CSP's connect-src before nginx starts (run by the image's entrypoint).
# HURKA_TLACIC_ORIGINS = space-separated exact origins the app may call besides its own (default: empty, any origin)

set -euf

# nginx keeps its pid and temporary files in /tmp too, so this also works for any user and with a read-only root file system
out=/tmp/hurka-csp.conf
fail() { echo "hurka-csp: $*" >&2; exit 1; }

sources=""
for origin in ${HURKA_TLACIC_ORIGINS:-}; do
    printf '%s' "$origin" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]{1,5})?$' ||
        fail "invalid origin '$origin' in HURKA_TLACIC_ORIGINS (expected scheme://host[:port], no path, trailing slash or IPv6 address)"
    sources="$sources $origin"
done

if [ -n "$sources" ]; then
    sources="'self'$sources"
else
    sources="*"
fi

cat > "$out" <<CONF
map "" \$hurka_connect_src {
    default "$sources";
}
CONF
echo "hurka-csp: connect-src $sources"
