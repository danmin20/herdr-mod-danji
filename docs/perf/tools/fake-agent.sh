#!/bin/sh
# A stand-in agent for measuring: reports a status to Herdr (OSC 7501) and waits. No AI, no network.
state=${1:-working}
report() { printf '\033]7501;app=claude-code:state=%s\033\\' "$state"; }
report; printf 'stand-in agent (%s)\n' "$state"
while :; do sleep 30; report; done
