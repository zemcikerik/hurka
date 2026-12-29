cmake_minimum_required(VERSION 3.25)
project(hurka LANGUAGES C CXX)

if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
    set(CMAKE_BUILD_TYPE Release CACHE STRING "Build type" FORCE)
endif()

include(cmake/Dependencies.cmake)

option(HURKA_DEPENDENCIES_ONLY "Build the Docker dependency layer" OFF)
if(HURKA_DEPENDENCIES_ONLY)
    return()
endif()

add_executable(hurka
    src/main.cpp
    src/api/access.cpp
    src/api/event_stream.cpp
    src/api/http_server.cpp
    src/api/json.cpp
    src/api/login.cpp
    src/api/long_requests.cpp
    src/api/requests.cpp
    src/api/routes.cpp
    src/config/config.cpp
    src/printing/code_pages.cpp
    src/printing/device.cpp
    src/printing/encoding.cpp
    src/printing/file_output.cpp
    src/printing/interrupt.cpp
    src/printing/output.cpp
    src/printing/tcp_output.cpp
    src/spool/events.cpp
    src/spool/job.cpp
    src/spool/job_store.cpp
    src/spool/printer_state.cpp
    src/spool/spool.cpp
    src/storage/data_dir.cpp
    src/util/bcrypt.cpp
    src/util/iconv.cpp
    src/util/posix.cpp
    src/util/text.cpp
)
target_compile_features(hurka PRIVATE cxx_std_20)
target_include_directories(hurka PRIVATE src)
target_compile_options(hurka PRIVATE -Wall -Wextra -Wpedantic)
target_link_libraries(hurka PRIVATE http SQLiteCpp picosha2 crypt_blowfish yaml-cpp::yaml-cpp nlohmann_json::nlohmann_json)
