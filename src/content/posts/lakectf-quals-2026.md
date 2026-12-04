---
title: "Lake CTF 2026 — Write-ups"
description: "Solutions for some challenges from EventName CTF 2026"
pubDatetime: 2026-11-18T09:00:00+07:00
draft: false
kind: writeup
platform: ctf
event: "LakeCTF 2026"
category: misc # the main category of the post; use misc if it is really mixed
retired: true # event ended, write-ups allowed
tags: [lakectf-2026, ssti, heap, vm] # first tag = event tag, groups every post of this event
---

## Overview

| Field  | Value                                     |
| ------ | ----------------------------------------- |
| Event  | LakeCTF 2026 (2026-10-30 → 11-07)         |
| Format | Jeopardy, 1W                              |
| Team   | plogplus, solo                            |
| Site   | [ctftime](https://ctftime.org/event/3474) |

| Challenge       | Category | Points | Solves | Technique                   |
| --------------- | -------- | ------ | ------ | --------------------------- |
| The lost banana | rev      | 362    | 8      | esoteric Befunge-98         |
| Challenge Two   | pwn      | 300    | 41     | heap UAF → tcache poisoning |
| Challenge Three | rev      | 200    | 87     | custom VM bytecode          |

Short summary of the event: what was fun, what you learned.

---

## The lost banana (rev)

> **362 pts · 8 solves · author: razm0**
>
> Deep in the jungle, Wukong guards his last golden banana. The coordinates of his treasure are engraved in this 25*80 Cùn stone tablet. The legend of it has been passed down since his great-great-great-great-great-great-great-grandfather Chris Pressey inscribed it in years far gone. Today, even the wisest monkey couldn't understand it.

### Recon

The chall give a file `golden-banana.txt` full of strange characters:

```
> 0038*p 0338*p "G"238*p "S"438*p > ~ :55+`! #v_ 038*g37*p 038*g1+038*p v
                                  ^                                     <
v                                             <
> $ 0138*p v
...
```

Looking into the challenge tilte, we can notes mention `25*80` and `Chris Pressey`. Combinding this with the file contents gives we have:

- **Chris Pressey** is creator of esoteric language **Befunge**.
- **25\*80** match the exact grid size of **Befunge** (80 columns x 25 rows)

So this must be a Befunge program :v

Some info about Befunge operators: The instruction pointer move across a 2D grid, `> < ^ v` change direction, `_ |` branch based on the top of the stack, `#` jump to the next cell, `~` reads one charactor, `,` prints a charactor, `g`/`p` read or write a grid cell (`g`: pop `y`, `x`; `p`: pop `y`, `x`, `v`), `...` pushs each charactor of a string, `` ` `` is greater than operator, `@` end the program.

### Analysis

Looking into `golden-banana.txt` content:

```
row 0       initialization + input reading loop
rows 3-7    loop 1 (forward pass)
rows 9-13   loop 2 (backward pass + comparison)
rows 15-16  print Correct / Wrong
row 20      +xn./l<Lg$;k>|$8cA?d)J/'U      <- target values (25 chars)
row 21      (input buffer)
row 22      12346789                       <- multiplier lookup table
row 24      (variable storage)
```

Strings like `39E`, `GNU`, and `FEB` scattered on the right side of the grid are just decoration and decoys.

Variables are stored in row `38* = 24`:

| Cell   | Meaning          | Initial value |
| ------ | ---------------- | ------------- |
| (0,24) | input length n   | 0             |
| (1,24) | index i          | 0             |
| (2,24) | s1, loop 1 state | 'G' = 71      |
| (3,24) | error count err  | 0             |
| (4,24) | s2, loop 2 state | 'S' = 83      |

## Solver Script

```python
T = "+xn./l<Lg$;k>|$8cA?d)J/'U"
n = len(T)

# Loop 2 (backward)
b = [0] * n
s2 = 83                                   # 'S'
for i in range(n - 1, -1, -1):
    x = (ord(T[i]) - 32 - i*53 - s2) * pow(11, -1, 95) % 95
    b[i] = x if x >= 32 else x + 95
    s2 = ord(T[i])

# Loop 1 (forward)
flag = ""
s1, M = 71, 7                             # 'G', initial multiplier
for i in range(n):
    x = (b[i] - 32 - i*37 - s1) * pow(M, -1, 95) % 95
    flag += chr(x if x >= 32 else x + 95)
    s1 = b[i]
    M = int("12346789"[b[i] % 8])         # simulate self-modifying code

print(flag)
```

## Verification

```python
# bf.py
import sys
src=open(sys.argv[1]).read().split('\n'); inp=list(sys.argv[2]+'\n')
G=[[32]*80 for _ in range(25)]
for y,l in enumerate(src[:25]):
    for x,c in enumerate(l[:80]): G[y][x]=ord(c)
x=y=0;dx,dy=1,0;S=[];sm=False;out=''
pop=lambda: S.pop() if S else 0
while True:
    c=chr(G[y][x])
    if sm:
        if c=='"': sm=False
        else: S.append(ord(c))
    elif c.isdigit(): S.append(int(c))
    elif c=='"': sm=True
    elif c in '+-*/%`':
        b,a=pop(),pop()
        S.append({'+':a+b,'-':a-b,'*':a*b,'/':a//b if b else 0,'%':a%b if b else 0,'`':int(a>b)}[c])
    elif c=='!': S.append(int(not pop()))
    elif c=='>': dx,dy=1,0
    elif c=='<': dx,dy=-1,0
    elif c=='^': dx,dy=0,-1
    elif c=='v': dx,dy=0,1
    elif c=='_': dx,dy=(-1,0) if pop() else (1,0)
    elif c=='|': dx,dy=(0,-1) if pop() else (0,1)
    elif c==':': v=pop(); S+=[v,v]
    elif c=='\\': b,a=pop(),pop(); S+=[b,a]
    elif c=='$': pop()
    elif c==',': out+=chr(pop())
    elif c=='.': out+=str(pop())+' '
    elif c=='#': x,y=(x+dx)%80,(y+dy)%25
    elif c=='g': yy,xx=pop(),pop(); S.append(G[yy][xx])
    elif c=='p': yy,xx,v=pop(),pop(),pop(); G[yy][xx]=v
    elif c=='~': S.append(ord(inp.pop(0)) if inp else -1)
    elif c=='@': break
    x,y=(x+dx)%80,(y+dy)%25
print(out)
```

```
$ python3 bf.py golden-banana.txt 'EPFL{<REDACTED>}'
Correct! :)
$ python3 bf.py golden-banana.txt 'EPFL{test}'
Wrong! :(
```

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
