ARG DEBIAN=debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979

FROM ${DEBIAN} AS build
RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ cmake make python3 ca-certificates

WORKDIR /src
COPY CMakeLists.txt .
COPY cmake cmake
RUN cmake -S . -B /build -DCMAKE_BUILD_TYPE=Release -DHURKA_DEPENDENCIES_ONLY=ON && \
    cmake --build /build -j2
COPY src src
RUN cmake -S . -B /build -DHURKA_DEPENDENCIES_ONLY=OFF && \
    cmake --build /build -j2 && \
    install -s /build/hurka /usr/local/bin/hurka


FROM ${DEBIAN}
RUN install -d -o 10001 -g 10001 /app/data

WORKDIR /app
COPY --from=build /usr/local/bin/hurka /usr/local/bin/
COPY --from=build /build/_deps/http-src/LICENSE /usr/share/doc/hurka/cpp-httplib.LICENSE
COPY --from=build /build/_deps/json-src/LICENSE.MIT /usr/share/doc/hurka/json.LICENSE
COPY --from=build /build/_deps/yaml-src/LICENSE /usr/share/doc/hurka/yaml-cpp.LICENSE
COPY --from=build /build/_deps/sqlitecpp-src/LICENSE.txt /usr/share/doc/hurka/SQLiteCpp.LICENSE
COPY --from=build /build/_deps/picosha2-src/LICENSE /usr/share/doc/hurka/picosha2.LICENSE
COPY config config

USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["hurka", "--listen", "0.0.0.0"]
CMD ["config/printers.yaml"]
