#!/usr/bin/env sh
# SPDX-License-Identifier: GPL-3.0-only
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror -pedantic -Iinclude src/mechanics.cpp tests/mechanics_test.cpp -o "$tmp/mechanics_test"
"$tmp/mechanics_test"
