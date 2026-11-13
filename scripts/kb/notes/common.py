"""Shared helpers for the original concept-note sources (scripts/kb/notes/src_*.py)."""
import math, re
NS = {k: getattr(math, k) for k in dir(math) if not k.startswith("_")}
NS.update(comb=math.comb, factorial=math.factorial, math=math, pow=pow)
NOTES = []

def _fmt(m):
    expr, _, f = m.group(1).rpartition(":")
    if not _: expr, f = m.group(1), ""
    v = eval(expr, {"__builtins__": {"round": round, "abs": abs, "sum": sum, "range": range, "min": min, "max": max}}, NS)
    return format(v, f) if f else str(v)

def n(cluster, slug, level, title, aliases, formulas, body, subject):
    """cluster: topic cluster id (becomes unitId); body may contain <<python expr|format>> computed values."""
    body = re.sub(r"<<(.+?)>>", _fmt, body.strip())
    NOTES.append(dict(id=f"n-{subject[:3]}-{slug}", subject=subject, unitId=cluster, level=level, title=title,
                      aliases=aliases, keyFormulas=formulas, body=body, source="original", topic=slug))
