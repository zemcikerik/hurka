include(FetchContent)
find_package(Threads REQUIRED)
find_package(Python3 REQUIRED COMPONENTS Interpreter)

FetchContent_Declare(http
    URL https://codeload.github.com/yhirose/cpp-httplib/tar.gz/refs/tags/v0.72.0
    URL_HASH SHA256=9de44ef21c61ed0ab09d2f3d3ee31fb3d51b7c2926c6da4623f409df8ba2f510
    SOURCE_SUBDIR header-only)

FetchContent_Declare(sqlite
    URL https://www.sqlite.org/2026/sqlite-amalgamation-3550000.zip
    URL_HASH SHA256=c3408626159420e3096ff78825648787eb92e3e1250ecbae1ea096cfeb1fd782)

FetchContent_Declare(sqlitecpp
    URL https://codeload.github.com/SRombauts/SQLiteCpp/tar.gz/refs/tags/3.4.0
    URL_HASH SHA256=9910ad8bc0a821856bd6d9fa7cb0b457883108f2b803700256b451077ed6dc05
    SYSTEM)

FetchContent_Declare(yaml
    URL https://codeload.github.com/jbeder/yaml-cpp/tar.gz/refs/tags/yaml-cpp-0.9.0
    URL_HASH SHA256=25cb043240f828a8c51beb830569634bc7ac603978e0f69d6b63558dadefd49a)

FetchContent_Declare(json
    URL https://codeload.github.com/nlohmann/json/tar.gz/refs/tags/v3.12.0
    URL_HASH SHA256=4b92eb0c06d10683f7447ce9406cb97cd4b453be18d7279320f7b2f025c10187)

FetchContent_Declare(picosha2
    URL https://codeload.github.com/okdshin/PicoSHA2/tar.gz/refs/tags/v1.0.1
    URL_HASH SHA256=9983136544234e573fe07cc1a22fdf978ad7979043e7be2e9082f6d4991ff8a8
    SOURCE_SUBDIR header-only)

FetchContent_Declare(crypt_blowfish
    URL https://www.openwall.com/crypt/crypt_blowfish-1.3.tar.gz
    URL_HASH SHA256=83fa01fca6996fe8d882b7f8e9ba0305a5664936100b01481ea3c6a8ce8d72fd)

set(BUILD_SHARED_LIBS OFF)
set(YAML_CPP_BUILD_TOOLS OFF)
set(YAML_CPP_BUILD_CONTRIB OFF)

FetchContent_MakeAvailable(http sqlite yaml json picosha2 crypt_blowfish)
add_library(picosha2 INTERFACE)
target_include_directories(picosha2 SYSTEM INTERFACE ${picosha2_SOURCE_DIR})

add_library(crypt_blowfish STATIC ${crypt_blowfish_SOURCE_DIR}/crypt_blowfish.c)
target_include_directories(crypt_blowfish SYSTEM PUBLIC ${crypt_blowfish_SOURCE_DIR})

add_library(sqlite STATIC ${sqlite_SOURCE_DIR}/sqlite3.c)
target_include_directories(sqlite PUBLIC ${sqlite_SOURCE_DIR})
target_link_libraries(sqlite PUBLIC Threads::Threads ${CMAKE_DL_LIBS})

add_library(SQLite::SQLite3 ALIAS sqlite)
set(SQLITECPP_INTERNAL_SQLITE OFF)
set(SQLITECPP_FIND_SQLITE OFF)
set(SQLITE_ENABLE_COLUMN_METADATA OFF)
set(SQLITECPP_INCLUDE_SCRIPT OFF)
set(SQLITECPP_INSTALL OFF)
set(SQLITECPP_RUN_CPPLINT OFF)
set(SQLITECPP_RUN_CPPCHECK OFF)
FetchContent_MakeAvailable(sqlitecpp)

execute_process(
    COMMAND ${Python3_EXECUTABLE} ${http_SOURCE_DIR}/split.py -o ${CMAKE_CURRENT_BINARY_DIR}/http
    OUTPUT_QUIET COMMAND_ERROR_IS_FATAL ANY)
add_library(http STATIC ${CMAKE_CURRENT_BINARY_DIR}/http/httplib.cc)
target_compile_features(http PUBLIC cxx_std_20)
target_include_directories(http SYSTEM PUBLIC ${CMAKE_CURRENT_BINARY_DIR}/http)
target_link_libraries(http PUBLIC Threads::Threads)
