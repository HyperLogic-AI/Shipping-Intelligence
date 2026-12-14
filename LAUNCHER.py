#!/usr/bin/env python3
"""Start the dashboard and wait for the backend to become ready."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parent

def find_free_port():
    for port in range(5000, 5100):
        with socket.socket() as candidate:
            try:
                candidate.bind(('127.0.0.1', port))
                return port
            except OSError:
                continue
    raise RuntimeError('No free port found between 5000 and 5099')

def main():
    try:
        import flask
    except ImportError:
        print('Flask is missing. Install it with: python -m pip install flask')
        return 1
    try:
        port = find_free_port()
        url = f'http://127.0.0.1:{port}'
        env = os.environ.copy()
        env.update(PORT=str(port), PYTHONUNBUFFERED='1', PYTHONIOENCODING='utf-8')
        process = subprocess.Popen([sys.executable, str(ROOT / 'code' / 'server_simple.py')], cwd=ROOT, env=env)
        try:
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                if process.poll() is not None:
                    print(f'Server exited with code {process.returncode}.')
                    return process.returncode or 1
                try:
                    with urllib.request.urlopen(url + '/api/health', timeout=1) as response:
                        if response.status == 200:
                            break
                except (OSError, urllib.error.URLError):
                    time.sleep(0.2)
            else:
                print('Server did not become ready within 30 seconds.')
                return 1
            print(f'Dashboard ready: {url}', flush=True)
            webbrowser.open(url)
            return process.wait()
        except KeyboardInterrupt:
            print('\nStopping server...')
            return 0
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
    except (OSError, RuntimeError) as error:
        print(f'Could not start server: {error}')
        return 1

if __name__ == '__main__':
    sys.exit(main())
