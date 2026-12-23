#!/bin/sh
# Prints a file for lychee to read. In JS and JSON, turns \" into " and \/ into /
# so a link ends where it should. Lines keep their numbers.
case "$1" in
  *.js | *.json) exec sed -e 's/\\"/"/g' -e 's#\\/#/#g' "$1" ;;
  *) exec cat "$1" ;;
esac
