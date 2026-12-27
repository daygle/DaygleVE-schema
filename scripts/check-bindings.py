#!/usr/bin/env python3
"""Check that generated/typescript/index.ts matches the Rust types in src/.

Compares every `#[typeshare]` type: names, fields, field types, enum values,
and whether a field may be absent. Needs only Python 3.

The TypeScript file is maintained by hand because typeshare's own output is
not usable here: it rejects u64, emits TypeScript enums instead of string
unions, drops string constants, and marks fields with a custom serde default
as required.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCALARS = {"String": "string", "str": "string", "bool": "boolean"}
NUMBERS = {"u8", "u16", "u32", "u64", "usize", "i8", "i16", "i32", "i64", "f32", "f64"}


def ts_type(rust):
    """Translate a Rust type to the TypeScript type we expect."""
    rust = rust.strip().removeprefix("crate::").split("::")[-1] if "<" not in rust else rust.strip()
    array = re.fullmatch(r"\[(\w+); (\d+)\]", rust)
    if array:
        return "[" + ", ".join([ts_type(array[1])] * int(array[2])) + "]"
    generic = re.fullmatch(r"(\w+)<(.+)>", rust, re.S)
    if generic:
        outer, inner = generic[1], generic[2]
        if outer == "Option" and inner.startswith("Option<"):
            # A nested Option separates "no change" (absent) from "clear" (null).
            return ts_type(inner) + " | null"
        if outer in ("Option", "Box"):
            return ts_type(inner)
        if outer == "Vec":
            return ts_type(inner) + "[]"
        if outer in ("HashMap", "BTreeMap"):
            key, value = inner.split(",", 1)
            return f"Record<{ts_type(key)}, {ts_type(value)}>"
        return f"{outer}<{ts_type(inner)}>"
    if rust in NUMBERS:
        return "number"
    return SCALARS.get(rust, rust)


def snake(name):
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def read_rust():
    types = {}
    for path in sorted((ROOT / "src").glob("*.rs")):
        text = re.sub(r"//[^\n]*", "", path.read_text(encoding="utf-8"))
        for item in re.finditer(r"#\[typeshare\]\s*((?:#\[[^\]]*\]\s*)*)pub (struct|enum|type) (\w+)", text):
            attrs, kind, name = item.groups()
            rest = text[item.end():]
            if kind == "type":
                types[name] = ("alias", ts_type(rest[rest.index("=") + 1:rest.index(";")]))
                continue
            body = rest[rest.index("{") + 1:rest.index("\n}")]
            if kind == "enum":
                if 'rename_all = "snake_case"' not in attrs:
                    sys.exit(f"{path.name}: enum {name} is not snake_case; extend this script")
                variants = re.sub(r"#\[[^\]]*\]", "", body).split(",")
                values = [v.strip() for v in variants if v.strip()]
                if not all(re.fullmatch(r"\w+", v) for v in values):
                    sys.exit(f"{path.name}: enum {name} has variants with data; extend this script")
                types[name] = ("union", {snake(v) for v in values})
                continue
            fields = {}
            for field in re.finditer(r"((?:#\[[^\]]*\]\s*)*)pub (\w+):\s*(.+?),\s*(?=#|pub |$)", body + "\n", re.S):
                serde, field_name, rust = field.groups()
                if "rename" in serde or "flatten" in serde or "skip)" in serde:
                    sys.exit(f"{path.name}: {name}.{field_name} uses {serde.strip()}; extend this script")
                if rust.startswith("Option<") or "skip_serializing_if" in serde:
                    optional = "yes"
                elif "default" in serde:
                    # Requests may omit it, responses always include it.
                    optional = "either"
                else:
                    optional = "no"
                fields[field_name] = (ts_type(rust), optional)
            if len(fields) != len(re.findall(r"^\s*pub \w+:", body, re.M)):
                sys.exit(f"{path.name}: could not read every field of {name}")
            types[name] = ("struct", fields)
    return types


def read_ts():
    text = (ROOT / "generated/typescript/index.ts").read_text(encoding="utf-8")
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"^\s*//[^\n]*", "", text, flags=re.M)
    types = {}
    for name, body in re.findall(r"export interface (\w+)(?:<\w+>)? \{(.*?)\n?\}", text, re.S):
        fields = re.findall(r"(\w+)(\??):\s*([^;]+);", body)
        types[name] = ("struct", {f: (t.strip(), bool(q)) for f, q, t in fields})
    for name, value in re.findall(r"export type (\w+) =([^;]*);", text):
        values = re.findall(r'"([^"]*)"', value)
        types[name] = ("union", set(values)) if values else ("alias", value.strip())
    return types


def compare(rust, ts):
    problems = []
    for name in sorted(rust.keys() - ts.keys()):
        problems.append(f"{name}: missing from TypeScript")
    for name in sorted(ts.keys() - rust.keys()):
        problems.append(f"{name}: not in Rust")
    for name in sorted(rust.keys() & ts.keys()):
        (kind, want), (ts_kind, have) = rust[name], ts[name]
        if kind != ts_kind:
            problems.append(f"{name}: is a {kind} in Rust but a {ts_kind} in TypeScript")
        elif kind == "alias" and want != have:
            problems.append(f"{name}: should be {want}, is {have}")
        elif kind == "union" and want != have:
            problems.append(f"{name}: missing {sorted(want - have)}, unexpected {sorted(have - want)}")
        elif kind == "struct":
            for field in sorted(want.keys() - have.keys()):
                problems.append(f"{name}.{field}: missing from TypeScript")
            for field in sorted(have.keys() - want.keys()):
                problems.append(f"{name}.{field}: not in Rust")
            for field in sorted(want.keys() & have.keys()):
                (type_, optional), (ts_type_, ts_optional) = want[field], have[field]
                if type_ != ts_type_:
                    problems.append(f"{name}.{field}: should be {type_}, is {ts_type_}")
                if optional == "yes" and not ts_optional:
                    problems.append(f"{name}.{field}: can be absent, so it needs a `?`")
                if optional == "no" and ts_optional:
                    problems.append(f"{name}.{field}: is always present, so it must not have a `?`")
    return problems


def main():
    rust, ts = read_rust(), read_ts()
    if not rust:
        sys.exit("No #[typeshare] types found in src/")
    problems = compare(rust, ts)
    if problems:
        print("generated/typescript/index.ts does not match the Rust types:")
        for problem in problems:
            print(f"  {problem}")
        sys.exit(1)
    print(f"TypeScript bindings match all {len(rust)} Rust types.")


if __name__ == "__main__":
    main()
