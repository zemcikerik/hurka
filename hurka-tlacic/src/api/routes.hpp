#pragma once

namespace httplib { class Server; }
class Spool;

void configure_routes(httplib::Server& server, Spool& spool);
