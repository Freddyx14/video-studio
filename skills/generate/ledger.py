#!/usr/bin/env python3
"""The cost ledger (<generations>/ledger.json), shared by draft-image.sh and animate.sh.

kie.ai takes a job's credits when it accepts the job and gives them back if the job fails. So a job goes into the ledger the
moment kie.ai accepts it, at its quoted cost ("status": "submitted"), and is settled once its outcome is known: "done" at
the billed cost, or "failed" at 0. A job a script lost track of (it stopped polling, or could not read the result) stays
"submitted" and keeps counting toward the spend caps: look its task_id up at https://kie.ai/logs and settle it by hand.

  ledger.py submit <ledger> <task_id> <model> <type> <credits> <description>
  ledger.py settle <ledger> <task_id> done|failed [<billed credits>]      no billed credits: the quote stands
  ledger.py total  <ledger>
Each prints the ledger's running total. 1 credit = $0.005. Exits non-zero when the ledger could not be read or written.
Each change is one locked read-modify-write (<ledger>.lock), so runs that overlap never lose each other's entries.
"""
import contextlib, json, os, pathlib, sys, tempfile, time

usd = lambda credits: round(credits / 1000 * 5, 4)

def load(path):
    p = pathlib.Path(path)
    return json.loads(p.read_text()) if p.exists() and p.read_text().strip() else []

def save(path, data):
    """Write to a new temporary file of its own (never a fixed name another file could be planted at), then swap it in."""
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), prefix='.ledger-', suffix='.tmp')
    try:
        with os.fdopen(fd, 'w') as f: f.write(json.dumps(data, indent=2))
        os.replace(tmp, path)
    except BaseException:
        with contextlib.suppress(OSError): os.remove(tmp)
        raise

@contextlib.contextmanager
def locked(path, wait=30, stale=120):
    """Hold <ledger>.lock for one read-modify-write. The lock file is created exclusively (O_EXCL does not follow a
    planted symlink); one left by a run that crashed is taken over after `stale` seconds."""
    lock, deadline = f'{path}.lock', time.time() + wait
    while True:
        try: fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY); break
        except FileExistsError:
            with contextlib.suppress(FileNotFoundError):
                if time.time() - os.stat(lock).st_mtime > stale: os.remove(lock); continue
            if time.time() > deadline: sys.exit(f'The ledger is locked by another run ({lock}); if none is running, delete that file.')
            time.sleep(0.05)
    try: yield
    finally:
        os.close(fd)
        with contextlib.suppress(FileNotFoundError): os.remove(lock)

def main(cmd=None, path=None, *rest):
    if cmd not in ('submit', 'settle', 'total') or not path: sys.exit(__doc__)
    with locked(path):
        data = load(path)
        if cmd == 'submit':
            task, model, kind, credits, description = rest
            data.append({'timestamp': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'model': model, 'type': kind,
                         'cost_credits': int(credits), 'cost_usd': usd(int(credits)), 'description': description, 'task_id': task, 'status': 'submitted'})
            save(path, data)
        elif cmd == 'settle':
            task, status, billed = rest[0], rest[1], rest[2] if len(rest) > 2 else ''
            entry = next((e for e in reversed(data) if e.get('task_id') == task), None)
            if entry is None or status not in ('done', 'failed'): sys.exit(f'No ledger entry for task {task}, or status is not done|failed.')
            entry['status'] = status
            if status == 'failed': entry['cost_credits'] = 0                       # kie.ai gives a failed job's credits back
            elif billed.strip(): entry['cost_credits'] = int(round(float(billed)))
            entry['cost_usd'] = usd(entry['cost_credits'])
            save(path, data)
    open_jobs = sum(e.get('status') == 'submitted' for e in data)
    print(f"LEDGER_TOTAL_USD={sum(e.get('cost_usd', 0) for e in data):.2f}  ENTRIES={len(data)}" + (f"  NOT_SETTLED={open_jobs}" if open_jobs else ''))

if __name__ == '__main__': main(*sys.argv[1:])