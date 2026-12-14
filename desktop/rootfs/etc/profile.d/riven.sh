# RIVEN shell environment for terminals (package riven-session)
export EDITOR="${EDITOR:-nano}"
# History: a command typed with a leading space is not saved (handy for anything you would
# rather not keep, such as a token on the command line); duplicates are not saved either.
HISTCONTROL=ignoreboth
HISTSIZE=5000
HISTFILESIZE=10000
