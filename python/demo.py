#!/usr/bin/env python3
"""
Demo script for Custom-C-Print Flask REST API.

This script demonstrates various API calls to the Flask wrapper.
"""

import requests
import json
import time
import threading
from app import app

def demo_api_calls():
    """Demonstrate various API calls."""
    base_url = 'http://localhost:5000'

    print("🚀 Custom-C-Print REST API Demo")
    print("="*40)

    # Wait a bit for server to start
    time.sleep(1)

    try:
        # Health check
        print("\n1. Health Check:")
        response = requests.get(f"{base_url}/api/health")
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")

        # Simple string print
        print("\n2. Simple String Print:")
        payload = {"format": "Hello %s!", "args": ["World"]}
        response = requests.post(f"{base_url}/api/print",
                               json=payload)
        result = response.json()
        print(f"   Input: {payload}")
        print(f"   Output: {result.get('output', '').strip()}")

        # Multiple arguments
        print("\n3. Multiple Arguments:")
        payload = {"format": "%s is %i years old and has %d dollars",
                  "args": ["Alice", 25, 1500.75]}
        response = requests.post(f"{base_url}/api/print",
                               json=payload)
        result = response.json()
        print(f"   Input: {payload}")
        print(f"   Output: {result.get('output', '').strip()}")

        # Integer formats
        print("\n4. Integer Formats:")
        payload = {"format": "Signed: %i, Unsigned: %I, Long: %l",
                  "args": [42, 42, 42]}
        response = requests.post(f"{base_url}/api/print",
                               json=payload)
        result = response.json()
        print(f"   Input: {payload}")
        print(f"   Output: {result.get('output', '').strip()}")

        # Get supported formats
        print("\n5. Supported Formats:")
        response = requests.get(f"{base_url}/api/supported-formats")
        formats = response.json()
        print(f"   Base formats: {len(formats['base_formats'])} supported")
        for fmt, desc in list(formats['base_formats'].items())[:5]:
            print(f"     {fmt} -> {desc}")
        print("     ... and more")

        # Register custom format
        print("\n6. Register Custom Format:")
        payload = {"specifier": "v", "description": "vector format"}
        response = requests.post(f"{base_url}/api/register-format",
                               json=payload)
        result = response.json()
        print(f"   Registered: {result.get('specifier')} - {result.get('description')}")

        print("\n✅ Demo completed successfully!")

    except requests.exceptions.ConnectionError:
        print("❌ Error: Could not connect to Flask server")
        print("   Make sure to run: python app.py")
    except Exception as e:
        print(f"❌ Error: {e}")

def run_flask_server():
    """Run the Flask server in a thread."""
    app.run(debug=False, host='0.0.0.0', port=5000, use_reloader=False)

if __name__ == '__main__':
    print("Starting Flask server in background...")

    # Start Flask server in a separate thread
    server_thread = threading.Thread(target=run_flask_server, daemon=True)
    server_thread.start()

    # Run the demo
    demo_api_calls()