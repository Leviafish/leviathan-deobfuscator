#!/usr/bin/env python3
"""
Leviathan Obfuscator - HTTP Server Wrapper
Runs as a long-running web service for Render deployment.
"""

import sys
import os
import json
import tempfile
import subprocess
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import threading
import time

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import leviathan


class LeviathanHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        
        if parsed.path == '/health':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'status': 'ok', 'service': 'leviathan-obfuscator'}).encode())
            return
            
        if parsed.path == '/':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({
                'service': 'Leviathan Obfuscator',
                'version': '2.0.0',
                'endpoints': {
                    'POST /obfuscate': 'Obfuscate Lua code',
                    'GET /health': 'Health check'
                },
                'usage': {
                    'curl': 'curl -X POST http://localhost:8080/obfuscate -H "Content-Type: application/json" -d \'{"code": "print(\"hello\")", "preset": "maximum", "seed": 123}\''
                }
            }).encode())
            return
            
        self.send_response(404)
        self.end_headers()
        
    def do_POST(self):
        parsed = urlparse(self.path)
        
        if parsed.path != '/obfuscate':
            self.send_response(404)
            self.end_headers()
            return
            
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'Invalid JSON'}).encode())
            return
            
        # Extract parameters
        code = data.get('code', '')
        preset = data.get('preset', 'maximum')
        seed = data.get('seed')
        
        if not code:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'Missing required field: code'}).encode())
            return
            
        # Validate preset
        valid_presets = ['fast', 'balanced', 'strong', 'extreme', 'maximum']
        if preset not in valid_presets:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': f'Invalid preset. Valid: {valid_presets}'}).encode())
            return
            
        # Validate seed
        if seed is not None:
            try:
                seed = int(seed)
            except (ValueError, TypeError):
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'error': 'Seed must be an integer'}).encode())
                return
                
        # Obfuscate
        try:
            opts = {'preset': preset}
            if seed is not None:
                opts['seed'] = seed
                
            ok, output, stats = leviathan.obfuscate(code, opts)
            
            if not ok:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'error': output}).encode())
                return
                
            # Success
            response = {
                'success': True,
                'output': output,
                'stats': {
                    'preset': stats.preset,
                    'output_bytes': stats.output_bytes,
                    'vm': stats.vm,
                    'renamed': stats.renamed,
                    'vm_level': stats.vm_level
                }
            }
            
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(response).encode())
            
        except Exception as e:
            self.send_response(500)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode())
            
    def log_message(self, format, *args):
        # Suppress default log messages
        pass


def run_server(port=8080):
    server = HTTPServer(('0.0.0.0', port), LeviathanHandler)
    print(f"Leviathan Obfuscator HTTP Server starting on port {port}...")
    print(f"Health check: http://localhost:{port}/health")
    print(f"Obfuscate endpoint: POST http://localhost:{port}/obfuscate")
    server.serve_forever()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    run_server(port)