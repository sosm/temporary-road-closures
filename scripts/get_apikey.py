#!/usr/bin/env python3
"""Retrieve or create an API key using an account username and password."""

import argparse
import getpass
import ipaddress
import json
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def api_url(value):
    parts = urlsplit(value)
    if (
        not parts.hostname
        or parts.username
        or parts.password
        or parts.query
        or parts.fragment
    ):
        raise argparse.ArgumentTypeError(
            "Use an API base URL without credentials or a query"
        )
    try:
        loopback = (
            parts.hostname == "localhost"
            or ipaddress.ip_address(parts.hostname).is_loopback
        )
    except ValueError:
        loopback = False
    if parts.scheme != "https" and not (parts.scheme == "http" and loopback):
        raise argparse.ArgumentTypeError("Use HTTPS, except for a loopback address")
    return value.rstrip("/")


def request_json(opener, url, method="GET", body=None, token=None):
    headers = {"Accept": "application/json"}
    if body is not None:
        body = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = Request(url, data=body, headers=headers, method=method)
    with opener.open(request, timeout=30) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--username", required=True, help="Account username or email")
    parser.add_argument(
        "--api-url",
        type=api_url,
        default="http://localhost:8000",
        help="API base URL (default: http://localhost:8000)",
    )
    args = parser.parse_args()
    password = getpass.getpass("Password: ")
    opener = build_opener(NoRedirects())
    base = args.api_url + "/api/v1"

    try:
        login = request_json(
            opener,
            base + "/auth/login",
            method="POST",
            body={"username": args.username, "password": password},
        )
        token = login["access_token"]
        try:
            result = request_json(opener, base + "/users/me/api-key", token=token)
        except HTTPError as exc:
            if exc.code != 404:
                raise
            error = json.load(exc)
            if error.get("message") != "No API key exists for this user":
                raise
            print("No API key exists; creating one.", file=sys.stderr)
            result = request_json(
                opener, base + "/auth/regenerate-api-key", method="POST", token=token
            )
        print(result["api_key"])
    except HTTPError as exc:
        print(f"API request failed: HTTP {exc.code} {exc.reason}", file=sys.stderr)
        return 1
    except (URLError, TimeoutError, ValueError, KeyError) as exc:
        print(f"API request failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
