import re, pathlib
R = pathlib.Path(__file__).resolve().parent
src = R / 'src'
head = (src / 'head.html').read_text(encoding='utf8')
css = (src / 'app.css').read_text(encoding='utf8') + '\n' + (src / 'app2.css').read_text(encoding='utf8') + '\n' + (src / 'bento.css').read_text(encoding='utf8')
head = head.replace('</head>', '<style>\n' + css + '</style>\n</head>')
body = (src / 'body.html').read_text(encoding='utf8')
js = '\n'.join((src / f).read_text(encoding='utf8') for f in ['icons.js', 'core.js', 'brand.js', 'site.js', 'crm.js', 'planedit.js', 'arch.js', 'ops.js', 'siteplan.js', 'client.js', 'boss.js', 'bento.js', 'init.js'])
js = js.replace('</script', '<\\/script')
out = head + body + '<script>\n' + js + '\n</script>\n</body>\n</html>\n'
(R / 'index.html').write_text(out, encoding='utf8')
print('index.html', len(out))
