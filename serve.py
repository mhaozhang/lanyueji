#!/usr/bin/env python3
"""Serve the local backup site over HTTP.

Usage:
    python3 serve.py [port]        default port 8899
Binds to 0.0.0.0 so it works from the same machine and LAN.
"""
import http.server
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8899


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # allow local audio/video range requests to work in browsers
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # keep console tidy; comment out to see every request
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    url = f"http://127.0.0.1:{PORT}/"
    print(f"Serving {ROOT}")
    print(f"Open in browser: {url}")
    print("Press Ctrl+C to stop.")
    with Server(("0.0.0.0", PORT), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
