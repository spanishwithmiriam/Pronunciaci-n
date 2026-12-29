"""Retira los resúmenes de clase 3 días después de su creación."""
import datetime as dt, pathlib, shutil, subprocess, sys

DIAS = 3
BKK = dt.timezone(dt.timedelta(hours=7))

def git(*a):
    return subprocess.run(["git", "-c", "core.quotepath=off", *a], check=True,
                          capture_output=True, text=True).stdout

def es_resumen(p):
    return "<title>Resumen de clase" in p.read_text(encoding="utf-8", errors="replace")

def creado(path):
    out = git("log", "-1", "--diff-filter=A", "--format=%ct", "--", path).strip()
    return dt.datetime.fromtimestamp(int(out), BKK).date() if out else None

def main(todos=False):
    hoy = dt.datetime.now(BKK).date()
    for path in git("ls-files", "*.html").splitlines():
        p = pathlib.Path(path)
        if not es_resumen(p):
            continue
        portada = len(p.parts) == 2 and p.name == "index.html"
        # En las portadas cuenta la última modificación: se reescriben con cada clase.
        if portada:
            fecha = dt.datetime.fromtimestamp(int(git("log", "-1", "--format=%ct", "--", path)), BKK).date()
        else:
            fecha = creado(path)
        if not todos and (fecha is None or (hoy - fecha).days < DIAS):
            continue
        if portada:
            shutil.copyfile("404.html", p)
            git("add", path)
        else:
            git("rm", "-q", path)
        print("retirado", path)

if __name__ == "__main__":
    main("--todos" in sys.argv)
