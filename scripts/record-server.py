#!/usr/bin/env python3
"""Serves the recording page at home: to this Mac, and to a phone on the same Wi-Fi. Nothing goes online.

    python3 scripts/record-server.py        (Ctrl-C stops it)

Each recording is saved at once as a WAV file in "Aury recordings" in Documents. Only the files of this one page are
served, and only to someone who has the whole address: it holds a secret word. A phone gives its microphone only to an
https page, so the phone's address uses a certificate made here; the phone warns about it once for each address. When the
Mac changes networks the address changes too: the page on the Mac shows the one that works now. Tested in tests/record.cjs.
"""
import ipaddress, json, os, re, secrets, socket, ssl, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAKES = Path(os.environ.get('AURY_TAKES') or Path.home() / 'Documents' / 'Aury recordings')
KEEP = Path(os.environ.get('AURY_KEEP') or Path.home() / 'Library' / 'Application Support' / 'aury-record')
HERE, PHONE = int(os.environ.get('AURY_PORT', 4181)), int(os.environ.get('AURY_PHONE_PORT', 4443))
KINDS = {'html': 'text/html; charset=utf-8', 'css': 'text/css', 'js': 'text/javascript', 'woff2': 'font/woff2', 'webp': 'image/webp'}
FILES = {'record.html', 'learn.css', 'record.css', 'learn-path.js', 'data/reading-words.js', 'own-sounds.js', 'record.js',
         'fonts/grandstander.woff2', 'fonts/andika.woff2', 'fonts/andika-bold.woff2', 'learn-art/star.webp'}
MOST = 5_000_000


def names():
    """Every recording there can be, as a file name: also one that is built in already may be said again."""
    code = '''const P = require("./learn-path.js"), W = require("./data/reading-words.js");
        process.stdout.write(JSON.stringify([...P.STEPS.flatMap((s) => s.letters).map(P.heard), ...W.ready, ...W.BOOK, ...W.TODO, ...W.NEXT]))'''
    said = subprocess.run(['node', '-e', code], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return {re.sub(r'[^a-z]+', '-', n.lower()).strip('-') for n in json.loads(said)}


def code(text):
    """The picture a phone's camera reads: drawn by the Mac itself. Without it, the address stands there in letters."""
    draw = '''ObjC.import("CoreImage"); ObjC.import("AppKit");
        function run([text]) {
          const f = $.CIFilter.filterWithName("CIQRCodeGenerator");
          f.setValueForKey($(text).dataUsingEncoding($.NSUTF8StringEncoding), "inputMessage");
          return $.NSBitmapImageRep.alloc.initWithCIImage(f.outputImage).representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()).base64EncodedStringWithOptions(0).js;
        }'''
    try:
        return subprocess.run(['/usr/bin/osascript', '-l', 'JavaScript', '-e', draw, text], capture_output=True, text=True, check=True, timeout=20).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return ''


def page(phone):
    """The page without the way back into the app and without its lock: neither is there on the phone."""
    html = (ROOT / 'record.html').read_text()
    html = re.sub(r'<script src="adventures\.js" defer></script>\n|  <a class="back" href="report\.html">.*?</a>\n', '', html)
    if phone:  # Seen on the Mac: where the phone finds it now.
        at, picture = phone
        html = html.replace('</main>', f'''</main>
<aside id="phone">{f'<img src="data:image/png;base64,{picture}" alt="{at}">' if picture else ''}<p><b>Rather on your phone?</b> {'Point its camera here.' if picture else f'Open {at}.'} It has to be on the same Wi-Fi. It warns you once, because the page comes from your own Mac: tap “Show Details”, then “visit this website”.</p></aside>''', 1)
    return html.replace('<title>', '<meta name="takes" content="1">\n<title>', 1).encode()


class Handler(BaseHTTPRequestHandler):
    timeout = 30
    key, known, phone = '', set(), None

    def log_message(self, *_):
        pass

    def answer(self, code, body=b'', kind='text/plain'):
        self.send_response(code)
        for k, v in {'Content-Type': kind, 'Content-Length': str(len(body)), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'}.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def asked(self):
        """What is asked for, or None without the secret word."""
        _, key, *rest = self.path.split('?')[0].split('/') + ['']
        return '/'.join(rest).rstrip('/') if secrets.compare_digest(key.encode(), self.key.encode()) else None

    def take(self, what):
        m = re.fullmatch(r'takes/([a-z-]+)\.wav', what or '')
        return TAKES / (m[1] + '.wav') if m and m[1] in self.known else None

    def do_GET(self):
        what = self.asked()
        if what in ('', 'record.html'):
            return self.answer(200, page(None if isinstance(self.connection, ssl.SSLSocket) else self.phone), KINDS['html']) if what else self.answer(404)
        if what == 'takes':
            have = {k: sorted(p.stem for p in d.glob('*.wav') if p.stem in self.known) for k, d in (('there', TAKES), ('again', TAKES / 'again'))}
            return self.answer(200, json.dumps(have).encode(), 'application/json')
        if what in FILES:
            return self.answer(200, (ROOT / what).read_bytes(), KINDS[what.rsplit('.', 1)[1]])
        file = self.take(what)
        return self.answer(200, file.read_bytes(), 'audio/wav') if file and file.exists() else self.answer(404)

    def do_PUT(self):
        file, size = self.take(self.asked()), int(self.headers.get('Content-Length') or 0)
        if not file or not 44 < size <= MOST:
            self.close_connection = True
            return self.answer(400)
        body = self.rfile.read(size)
        if len(body) != size or body[:4] != b'RIFF':
            return self.answer(400)
        part = file.with_suffix('.%d.part' % threading.get_ident())  # Whole or not at all.
        part.write_bytes(body)
        part.replace(file)
        self.answer(204)


def address():
    """This Mac's own address on the Wi-Fi. Nothing is sent."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(('192.0.2.1', 9))
            return s.getsockname()[0]
        except OSError:
            return None


def phone(ip):
    """The page for the phone, at this address, with a certificate for it."""
    # The one made for this address before is used again, so that the phone does not warn once more after a restart.
    old = subprocess.run(['/usr/bin/openssl', 'x509', '-in', KEEP / 'cert.pem', '-noout', '-text', '-checkend', '86400'], capture_output=True, text=True)
    if old.returncode or f'IP Address:{ip}\n' not in old.stdout or not (KEEP / 'key.pem').exists():
        subprocess.run(['/usr/bin/openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-subj', '/CN=Aury recordings', '-keyout', KEEP / 'key.pem', '-out', KEEP / 'cert.pem',
                    '-config', '/dev/stdin', '-extensions', 'v'], input=f'[req]\ndistinguished_name=d\n[d]\n[v]\nsubjectAltName=IP:{ip}\nextendedKeyUsage=serverAuth\n', text=True, capture_output=True, check=True)
    (KEEP / 'key.pem').chmod(0o600)
    safe = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    safe.load_cert_chain(KEEP / 'cert.pem', KEEP / 'key.pem')
    server = ThreadingHTTPServer((ip, PHONE), Handler)
    server.socket = safe.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def follow(at):
    """When the Mac joins another network, the phone's page moves along. Only on a private network, never on an open address."""
    now, server = None, None
    while True:
        ip = address()
        if ip and not ipaddress.ip_address(ip).is_private:
            ip = None
        if ip != now:
            if server:
                server.shutdown()
                server.server_close()
            now, server, Handler.phone = None, None, None
            try:
                if ip:
                    server, now = phone(ip), ip
                    Handler.phone = (f'https://{ip}:{PHONE}{at}', code(f'https://{ip}:{PHONE}{at}'))
                print(f'On the phone: {Handler.phone[0] if Handler.phone else "no network"}', flush=True)
            except (OSError, subprocess.CalledProcessError) as e:
                print(f'Not yet at {ip}: {e}', flush=True)
        time.sleep(5)


def main():
    TAKES.mkdir(parents=True, exist_ok=True)
    KEEP.mkdir(parents=True, exist_ok=True, mode=0o700)
    word = KEEP / 'word'
    if not word.exists():
        word.write_text(secrets.token_hex(6))
        word.chmod(0o600)
    Handler.key, Handler.known = word.read_text().strip(), names()
    at = f'/{Handler.key}/record.html'
    mac = ThreadingHTTPServer(('127.0.0.1', HERE), Handler)
    print(f'On this Mac:  http://127.0.0.1:{HERE}{at}', flush=True)
    if '--mac' not in sys.argv:
        threading.Thread(target=follow, args=(at,), daemon=True).start()
    mac.serve_forever()


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        pass
