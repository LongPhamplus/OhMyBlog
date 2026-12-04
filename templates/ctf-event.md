---
title: "EventName CTF 2026 — Write-ups"
description: "Solutions for N challenges from EventName CTF 2026: SSTI, heap overflow, custom VM reversing, ..."
pubDatetime: 2026-11-18T09:00:00+07:00
draft: true # flip to false only after the CTF has ENDED
kind: writeup
platform: ctf
event: "EventName CTF 2026"
category: web # the main category of the post; use misc if it is really mixed
retired: false # true = event is over and organizers allow write-ups
tags: [eventname-ctf-2026, ssti, heap, vm] # first tag = event tag, groups every post of this event
---

## Overview

| Field  | Value                                    |
| ------ | ---------------------------------------- |
| Event  | EventName CTF 2026 (YYYY-MM-DD → MM-DD)  |
| Format | Jeopardy, 48h                            |
| Team   | team name, placement / total teams       |
| Site   | [ctftime](https://ctftime.org/event/...) |

| Challenge        | Category | Points | Solves | Technique                   |
| ---------------- | -------- | ------ | ------ | --------------------------- |
| Challenge One    | web      | 450    | 23     | SSTI → sandbox escape       |
| Challenge Two    | pwn      | 300    | 41     | heap UAF → tcache poisoning |
| Challenge Three  | rev      | 200    | 87     | custom VM bytecode          |

Short summary of the event: what was fun, what you learned.

---

## Challenge One (web)

> **450 pts · 23 solves · author: someone**
>
> Paste the original challenge description here.

### Recon

```console
$ curl -si http://chall.local:1337/
HTTP/1.1 200 OK
Server: Werkzeug/3.x Python/3.12
```

### Analysis

Root cause, not just the payload.

```python file=app.py
@app.post("/render")
def render():
    return render_template_string(f"Hello {request.form['name']}")  # [!code highlight]
```

### Exploitation

```python file=solve.py
import requests
print(requests.post(URL, data={"name": "{{ ... }}"}).text)
```

> [!success]- Flag
> `EVENT{...}`

---

## Challenge Two (pwn)

> **300 pts · 41 solves · author: someone**
>
> Challenge description.

### Analysis

```console
$ checksec ./chall
    Arch:     amd64-64-little
    RELRO:    Full RELRO
    Stack:    Canary found
    NX:       NX enabled
    PIE:      PIE enabled
```

### Exploitation

```python file=exploit.py
from pwn import *
```

> [!success]- Flag
> `EVENT{...}`

---

## Challenge Three (rev)

> **200 pts · 87 solves**
>
> Challenge description.

### Analysis

```asm
mov eax, [rbp-0x14]
xor eax, 0x41
```

> [!success]- Flag
> `EVENT{...}`

---

## Unsolved / upsolved

- **Challenge Four (crypto)** — what you tried during the event, and the intended solution after reading other write-ups (link them).

## Lessons learned

- ...

## References

- Official / other teams' write-ups: ...
