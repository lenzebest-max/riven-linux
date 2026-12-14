# RIVEN terminal (package riven-session): prompt, welcome splash and first-run theme defaults for
# interactive bash. The work lives in /usr/share/riven/terminal/bashrc; this file only loads it.
# Konsole's RIVEN profile starts bash as a login shell, so every new tab or window comes through here.
# Turn parts off (no splash, no prompt): see the top of /usr/share/riven/terminal/bashrc.
if [ -n "${BASH_VERSION:-}" ] && [ -n "${PS1:-}" ] && [ -r /usr/share/riven/terminal/bashrc ]; then
  # shellcheck disable=SC1091
  case $- in *i*) . /usr/share/riven/terminal/bashrc ;; esac
fi
