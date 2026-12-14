.pragma library
// Cyber Lab cheat sheets: a few everyday commands per tool. Practice on 127.0.0.1 or systems you own.
var sheets = [
    { tool: "Nmap", pkg: "nmap", what: "Find open ports and the services behind them.", cmds: [
        { c: "nmap -sV 127.0.0.1", d: "Scan the 1000 most common ports and detect service versions" },
        { c: "nmap -p 47100-47199 127.0.0.1", d: "Scan only the Cyber Lab port range" },
        { c: "nmap -p- --min-rate 2000 127.0.0.1", d: "All 65535 TCP ports, quickly" },
        { c: "nmap -sC -sV -oN scan.txt 127.0.0.1", d: "Default scripts + versions, saved to a file" } ] },
    { tool: "Netcat", pkg: "ncat", what: "Talk to any TCP or UDP service by hand.", cmds: [
        { c: "nc 127.0.0.1 47100", d: "Connect and type to the service" },
        { c: "nc -lvnp 4444", d: "Listen for an incoming connection" },
        { c: "printf 'HELLO\\n' | nc -q1 127.0.0.1 47100", d: "Send one line and print the answer" } ] },
    { tool: "curl", pkg: "curl", what: "Make web requests and see exactly what comes back.", cmds: [
        { c: "curl -i http://127.0.0.1:47100/", d: "Show the response headers too" },
        { c: "curl -s http://127.0.0.1:47100/robots.txt", d: "Pages the site asks robots to skip" },
        { c: "curl -X POST -d 'user=admin&pass=x' http://127.0.0.1:47100/login", d: "Send a form" },
        { c: "curl -b 'session=abc' http://127.0.0.1:47100/admin", d: "Send a cookie" } ] },
    { tool: "Gobuster / ffuf", pkg: "gobuster", what: "Find hidden pages and folders on a web server.", cmds: [
        { c: "gobuster dir -u http://127.0.0.1:47100 -w words.txt", d: "Try every word as a path" },
        { c: "ffuf -u http://127.0.0.1:47100/FUZZ -w words.txt -mc 200,301,302", d: "Same with ffuf, keep only hits" } ] },
    { tool: "sqlmap", pkg: "sqlmap", what: "Test a form or URL parameter for SQL injection.", cmds: [
        { c: "sqlmap -u 'http://127.0.0.1:47100/item?id=1' --batch", d: "Test the id parameter" },
        { c: "sqlmap -u 'http://127.0.0.1:47100/item?id=1' --batch --dump", d: "Read the tables out" },
        { c: "' OR '1'='1", d: "The classic login bypass to try by hand" } ] },
    { tool: "John the Ripper", pkg: "john", what: "Crack password hashes with a wordlist.", cmds: [
        { c: "john --wordlist=words.txt hashes.txt", d: "Try every word in the list" },
        { c: "john --format=raw-sha256 --wordlist=words.txt hashes.txt", d: "Tell John the hash type" },
        { c: "john --show hashes.txt", d: "Show what has been cracked" } ] },
    { tool: "Hashcat & hashID", pkg: "hashcat", what: "Identify and crack hashes (GPU-accelerated).", cmds: [
        { c: "hashid '5f4dcc3b5aa765d61d8327deb882cf99'", d: "Guess the hash type" },
        { c: "hashcat -m 0 -a 0 hash.txt words.txt", d: "MD5 (-m 0) with a wordlist" },
        { c: "hashcat -m 1400 -a 3 hash.txt '?d?d?d?d'", d: "SHA-256, brute-force four digits" } ] },
    { tool: "tcpdump / TShark", pkg: "tshark", what: "Look inside captured network traffic.", cmds: [
        { c: "tshark -r capture.pcap", d: "List the packets in a capture file" },
        { c: "tshark -r capture.pcap -Y http.request -T fields -e http.request.uri", d: "Only the web pages that were asked for" },
        { c: "tcpdump -r capture.pcap -A 'tcp port 21'", d: "FTP traffic as text (passwords included)" } ] },
    { tool: "Encodings", pkg: "coreutils", what: "Decode what you find: base64, hex, ROT13.", cmds: [
        { c: "echo 'UklWRU4=' | base64 -d", d: "Decode base64" },
        { c: "echo '52495645 4e' | xxd -r -p", d: "Hex back to text" },
        { c: "echo 'EVIRA' | tr 'A-Za-z' 'N-ZA-Mn-za-m'", d: "ROT13" },
        { c: "sha256sum file.txt", d: "Fingerprint a file" } ] },
    { tool: "Files & forensics", pkg: "binutils", what: "Find what hides inside files.", cmds: [
        { c: "file mystery.bin", d: "What kind of file is it really?" },
        { c: "strings -n 6 mystery.bin | grep -i riven", d: "Readable text inside a binary" },
        { c: "exiftool photo.jpg", d: "Photo metadata (camera, GPS, comments)" },
        { c: "binwalk -e firmware.bin", d: "Find and extract files packed inside" } ] },
    { tool: "Linux privilege checks", pkg: "coreutils", what: "Audit your own system like an attacker would.", cmds: [
        { c: "sudo -l", d: "What may this user run as root?" },
        { c: "find / -perm -4000 -type f 2>/dev/null", d: "Programs that run as their owner (SUID)" },
        { c: "ss -tlnp", d: "Which programs listen on which ports" },
        { c: "ls -la /etc/cron*", d: "Scheduled jobs" } ] },
    { tool: "Hydra", pkg: "hydra", what: "Test logins against weak passwords (your own services only).", cmds: [
        { c: "hydra -l admin -P words.txt 127.0.0.1 -s 47100 http-post-form '/login:user=^USER^&pass=^PASS^:F=wrong'", d: "Try a wordlist on a web login" },
        { c: "hydra -L users.txt -P words.txt ftp://127.0.0.1:47100", d: "Users and passwords against FTP" } ] }
];
