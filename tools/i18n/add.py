"""Adds i18n keys to es.ts / en.ts (skips keys that already exist). Usage: python3 tools/i18n/add.py <es-block-file> <en-block-file>"""
import re, sys
def add(f, block):
    s = open(f).read()
    out = []
    for l in block.splitlines():
        m = re.match(r'\s*"([^"]+)":', l)
        if m and (('"%s":' % m.group(1)) in s or ("'%s':" % m.group(1)) in s):
            continue
        out.append(l)
    i = s.rstrip().rfind('};')
    s = s[:i] + "\n".join(out) + "\n" + s[i:]
    open(f, 'w').write(s)
if __name__ == '__main__':
    add('src/i18n/es.ts', open(sys.argv[1]).read())
    add('src/i18n/en.ts', open(sys.argv[2]).read())
