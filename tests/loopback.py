from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from http.client import HTTPConnection
class Proxy(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def run(self):
  prefix='/auth/v1' if self.path.startswith('/auth/v1') else '/rest/v1'
  if self.command!='OPTIONS':
   c=HTTPConnection('127.0.0.1',5581 if prefix.startswith('/auth') else 5582)
   c.request(self.command,self.path[len(prefix):],self.rfile.read(int(self.headers.get('Content-Length',0))),{k:v for k,v in self.headers.items() if k.lower() not in ['host','connection','apikey','accept-encoding'] and v!='Bearer local-test'})
   r=c.getresponse(); self.send_response(r.status)
   for k,v in r.getheaders():
    if k.lower() in ['content-type','content-range','preference-applied']:self.send_header(k,v)
  else:self.send_response(204)
  self.send_header('Access-Control-Allow-Origin','http://127.0.0.1:8241')
  self.send_header('Access-Control-Allow-Headers','* , authorization')
  self.send_header('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, PUT, OPTIONS')
  self.end_headers()
  if self.command!="OPTIONS":
   try:self.wfile.write(r.read())
   except (BrokenPipeError,ConnectionResetError):pass
 do_GET=do_POST=do_PATCH=do_DELETE=do_OPTIONS=do_PUT=run
ThreadingHTTPServer(('127.0.0.1',5580),Proxy).serve_forever()
