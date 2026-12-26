#pragma once
#include "config/config.hpp"

namespace httplib { class Server; }

void configure_access(httplib::Server& server, Access access);
