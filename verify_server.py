import urllib.request

paths = [
    'http://127.0.0.1:8000/major.html',
    'http://127.0.0.1:8000/js.js',
]

for p in paths:
    try:
        with urllib.request.urlopen(p, timeout=10) as r:
            data = r.read()
            print(p, r.status, len(data))
    except Exception as e:
        print('ERROR', p, e)
