"""Generate a reproducible starter corpus of 1,000 examples per language.

These are parameterized practice examples, not 3,000 independently authored programs.
They are intended for pipeline/evaluation development, not as a sufficient LLM corpus.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "data" / "coding_dataset_v2.jsonl"

PY = [
    ("sum", "Return the sum of an integer list.", "def solve(values):\n    return sum(values)", lambda i: f"assert solve([{i}, {i+1}, {-i}]) == {i+1}\nassert solve([]) == 0"),
    ("maximum", "Return the largest integer in a list, or None when empty.", "def solve(values):\n    return max(values) if values else None", lambda i: f"assert solve([{i}, {i+3}, {-i}]) == {i+3}\nassert solve([]) is None"),
    ("count_even", "Count the even integers in a list.", "def solve(values):\n    return sum(1 for value in values if value % 2 == 0)", lambda i: f"assert solve([{i}, {i+1}, {i+2}, {i+3}]) == 2"),
    ("reverse", "Return a string reversed.", "def solve(value):\n    return value[::-1]", lambda i: f"assert solve('sample{i}') == '{str(i)[::-1]}elpmas'"),
    ("palindrome", "Check whether a string is a palindrome, ignoring case.", "def solve(value):\n    cleaned = value.casefold()\n    return cleaned == cleaned[::-1]", lambda i: "assert solve('Level') is True\nassert solve('example') is False"),
    ("factorial", "Calculate the factorial of a non-negative integer.", "def solve(n):\n    if n < 0: raise ValueError('n must be non-negative')\n    result = 1\n    for value in range(2, n + 1): result *= value\n    return result", lambda i: f"assert solve({i % 9}) == {math.factorial(i % 9)}"),
    ("fibonacci", "Return the nth Fibonacci number, with F(0)=0 and F(1)=1.", "def solve(n):\n    if n < 0: raise ValueError('n must be non-negative')\n    a, b = 0, 1\n    for _ in range(n): a, b = b, a + b\n    return a", lambda i: f"assert solve({i % 15}) == {[0,1,1,2,3,5,8,13,21,34,55,89,144,233,377][i%15]}"),
    ("is_prime", "Return whether an integer is prime.", "def solve(n):\n    if n < 2: return False\n    divisor = 2\n    while divisor * divisor <= n:\n        if n % divisor == 0: return False\n        divisor += 1\n    return True", lambda i: f"assert solve({[2,3,5,7,11,13,17,19,23,29][i%10]}) is True\nassert solve(1) is False"),
    ("gcd", "Calculate the greatest common divisor of two non-negative integers.", "def solve(a, b):\n    while b: a, b = b, a % b\n    return a", lambda i: f"assert solve({12+i}, {18+i}) == {math.gcd(12+i,18+i)}"),
    ("clamp", "Clamp a number between an inclusive minimum and maximum.", "def solve(value, low, high):\n    if low > high: raise ValueError('low must not exceed high')\n    return max(low, min(value, high))", lambda i: f"assert solve({i-50}, -10, 10) == {max(-10,min(i-50,10))}"),
]

JS = [
    ("sum", "Return the sum of an integer array.", "function solve(values) { return values.reduce((total, value) => total + value, 0); }", lambda i: f"console.assert(solve([{i}, {i+1}, {-i}]) === {i+1});\nconsole.assert(solve([]) === 0);"),
    ("maximum", "Return the largest integer in an array, or null when empty.", "function solve(values) { return values.length ? Math.max(...values) : null; }", lambda i: f"console.assert(solve([{i}, {i+3}, {-i}]) === {i+3});\nconsole.assert(solve([]) === null);"),
    ("count_even", "Count the even integers in an array.", "function solve(values) { return values.filter(value => value % 2 === 0).length; }", lambda i: f"console.assert(solve([{i}, {i+1}, {i+2}, {i+3}]) === 2);"),
    ("reverse", "Return a string reversed.", "function solve(value) { return [...value].reverse().join(''); }", lambda i: f"console.assert(solve('sample{i}') === '{str(i)[::-1]}elpmas');"),
    ("palindrome", "Check whether a string is a palindrome, ignoring case.", "function solve(value) { const cleaned = value.toLocaleLowerCase(); return cleaned === [...cleaned].reverse().join(''); }", lambda i: "console.assert(solve('Level') === true);\nconsole.assert(solve('example') === false);"),
    ("factorial", "Calculate the factorial of a non-negative integer.", "function solve(n) { if (n < 0) throw new RangeError('n must be non-negative'); let result = 1; for (let value = 2; value <= n; value++) result *= value; return result; }", lambda i: f"console.assert(solve({i%9}) === {[1,1,2,6,24,120,720,5040,40320][i%9]});"),
    ("fibonacci", "Return the nth Fibonacci number, with F(0)=0 and F(1)=1.", "function solve(n) { if (n < 0) throw new RangeError('n must be non-negative'); let a = 0, b = 1; for (let k = 0; k < n; k++) [a, b] = [b, a + b]; return a; }", lambda i: f"console.assert(solve({i%15}) === {[0,1,1,2,3,5,8,13,21,34,55,89,144,233,377][i%15]});"),
    ("is_prime", "Return whether an integer is prime.", "function solve(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }", lambda i: f"console.assert(solve({[2,3,5,7,11,13,17,19,23,29][i%10]}) === true);\nconsole.assert(solve(1) === false);"),
    ("gcd", "Calculate the greatest common divisor of two non-negative integers.", "function solve(a, b) { while (b !== 0) [a, b] = [b, a % b]; return a; }", lambda i: f"console.assert(solve({12+i}, {18+i}) === {math.gcd(12+i,18+i)});"),
    ("clamp", "Clamp a number between an inclusive minimum and maximum.", "function solve(value, low, high) { if (low > high) throw new RangeError('low must not exceed high'); return Math.max(low, Math.min(value, high)); }", lambda i: f"console.assert(solve({i-50}, -10, 10) === {max(-10,min(i-50,10))});"),
]

JAVA = [
    ("sum", "Return the sum of an integer array.", "static int solve(int[] values) { int total = 0; for (int value : values) total += value; return total; }", lambda i: f"assert solve(new int[]{{{i}, {i+1}, {-i}}}) == {i+1};\nassert solve(new int[]{{}}) == 0;"),
    ("maximum", "Return the largest integer in an array, or null when empty.", "static Integer solve(int[] values) { if (values.length == 0) return null; int best = values[0]; for (int value : values) if (value > best) best = value; return best; }", lambda i: f"assert java.util.Objects.equals(solve(new int[]{{{i}, {i+3}, {-i}}}), Integer.valueOf({i+3}));\nassert solve(new int[]{{}}) == null;"),
    ("count_even", "Count the even integers in an array.", "static int solve(int[] values) { int count = 0; for (int value : values) if (value % 2 == 0) count++; return count; }", lambda i: f"assert solve(new int[]{{{i}, {i+1}, {i+2}, {i+3}}}) == 2;"),
    ("reverse", "Return a string reversed.", 'static String solve(String value) { return new StringBuilder(value).reverse().toString(); }', lambda i: f'assert solve("sample{i}").equals("{str(i)[::-1]}elpmas");'),
    ("palindrome", "Check whether a string is a palindrome, ignoring case.", 'static boolean solve(String value) { String cleaned = value.toLowerCase(java.util.Locale.ROOT); return cleaned.equals(new StringBuilder(cleaned).reverse().toString()); }', lambda i: 'assert solve("Level");\nassert !solve("example");'),
    ("factorial", "Calculate the factorial of a non-negative integer.", 'static long solve(int n) { if (n < 0) throw new IllegalArgumentException("n must be non-negative"); long result = 1; for (int value = 2; value <= n; value++) result *= value; return result; }', lambda i: f"assert solve({i%9}) == {math.factorial(i%9)}L;"),
    ("fibonacci", "Return the nth Fibonacci number, with F(0)=0 and F(1)=1.", "static long solve(int n) { if (n < 0) throw new IllegalArgumentException(\"n must be non-negative\"); long a = 0, b = 1; for (int k = 0; k < n; k++) { long next = a + b; a = b; b = next; } return a; }", lambda i: f"assert solve({i%15}) == {[0,1,1,2,3,5,8,13,21,34,55,89,144,233,377][i%15]}L;"),
    ("is_prime", "Return whether an integer is prime.", "static boolean solve(int n) { if (n < 2) return false; for (int d = 2; d <= n / d; d++) if (n % d == 0) return false; return true; }", lambda i: f"assert solve({[2,3,5,7,11,13,17,19,23,29][i%10]});\nassert !solve(1);"),
    ("gcd", "Calculate the greatest common divisor of two non-negative integers.", "static int solve(int a, int b) { while (b != 0) { int remainder = a % b; a = b; b = remainder; } return a; }", lambda i: f"assert solve({12+i}, {18+i}) == {math.gcd(12+i,18+i)};"),
    ("clamp", "Clamp a number between an inclusive minimum and maximum.", 'static int solve(int value, int low, int high) { if (low > high) throw new IllegalArgumentException("low must not exceed high"); return Math.max(low, Math.min(value, high)); }', lambda i: f"assert solve({i-50}, -10, 10) == {max(-10,min(i-50,10))};"),
]


# Additional independent task families broaden algorithm and data-structure coverage.
PY_EXTRA = [
    ("minimum", "Return the smallest integer in a non-empty list.", "def solve(values):\n    return min(values)", lambda i: f"assert solve([{i+2}, {-i}, {i+1}]) == {-i}"),
    ("average", "Return the arithmetic mean of a non-empty numeric list.", "def solve(values):\n    if not values: raise ValueError('values must not be empty')\n    return sum(values) / len(values)", lambda i: f"assert solve([{i}, {i+2}, {i+4}]) == {i+2}"),
    ("contains", "Return whether a list contains a target value.", "def solve(values, target):\n    return target in values", lambda i: f"assert solve([{i}, {i+1}, {i+2}], {i+1}) is True\nassert solve([{i}, {i+1}], {i+9}) is False"),
    ("count_vowels", "Count English vowels in a string, ignoring case.", "def solve(value):\n    return sum(char.lower() in 'aeiou' for char in value)", lambda i: f"assert solve('Skydive {i}') == 2\nassert solve('rhythm') == 0"),
    ("unique_sorted", "Return sorted unique integers from a list.", "def solve(values):\n    return sorted(set(values))", lambda i: f"assert solve([{i}, 2, {i}, 1]) == {sorted(set([i,2,1]))}"),
]
JS_EXTRA = [
    ("minimum", "Return the smallest integer in a non-empty array.", "function solve(values) { return Math.min(...values); }", lambda i: f"console.assert(solve([{i+2}, {-i}, {i+1}]) === {-i});"),
    ("average", "Return the arithmetic mean of a non-empty numeric array.", "function solve(values) { if (!values.length) throw new RangeError('values must not be empty'); return values.reduce((a,b)=>a+b,0)/values.length; }", lambda i: f"console.assert(solve([{i}, {i+2}, {i+4}]) === {i+2});"),
    ("contains", "Return whether an array contains a target value.", "function solve(values, target) { return values.includes(target); }", lambda i: f"console.assert(solve([{i}, {i+1}, {i+2}], {i+1}) === true);\nconsole.assert(solve([{i}, {i+1}], {i+9}) === false);"),
    ("count_vowels", "Count English vowels in a string, ignoring case.", "function solve(value) { return [...value].filter(c => 'aeiou'.includes(c.toLowerCase())).length; }", lambda i: f"console.assert(solve('Skydive {i}') === 2);\nconsole.assert(solve('rhythm') === 0);"),
    ("unique_sorted", "Return sorted unique integers from an array.", "function solve(values) { return [...new Set(values)].sort((a,b)=>a-b); }", lambda i: f"const actual = solve([{i}, 2, {i}, 1]);\nassert.deepEqual(actual, {json.dumps(sorted(set([i,2,1])))});"),
]
JAVA_EXTRA = [
    ("minimum", "Return the smallest integer in a non-empty array.", "static int solve(int[] values) { int best = values[0]; for (int value : values) if (value < best) best = value; return best; }", lambda i: f"assert solve(new int[]{{{i+2}, {-i}, {i+1}}}) == {-i};"),
    ("average", "Return the arithmetic mean of a non-empty numeric array.", "static double solve(int[] values) { if (values.length == 0) throw new IllegalArgumentException(); long total = 0; for (int value : values) total += value; return (double) total / values.length; }", lambda i: f"assert Math.abs(solve(new int[]{{{i}, {i+2}, {i+4}}}) - ({i+2}.0)) < 1e-9;"),
    ("contains", "Return whether an array contains a target value.", "static boolean solve(int[] values, int target) { for (int value : values) if (value == target) return true; return false; }", lambda i: f"assert solve(new int[]{{{i}, {i+1}, {i+2}}}, {i+1});\nassert !solve(new int[]{{{i}, {i+1}}}, {i+9});"),
    ("count_vowels", "Count English vowels in a string, ignoring case.", "static int solve(String value) { int count = 0; for (char c : value.toLowerCase(java.util.Locale.ROOT).toCharArray()) if (\"aeiou\".indexOf(c) >= 0) count++; return count; }", lambda i: f'assert solve("Skydive {i}") == 2;\nassert solve("rhythm") == 0;'),
    ("unique_sorted", "Return sorted unique integers from an array.", "static int[] solve(int[] values) { return java.util.Arrays.stream(values).distinct().sorted().toArray(); }", lambda i: f"assert java.util.Arrays.equals(solve(new int[]{{{i}, 2, {i}, 1}}), new int[]{{{', '.join(map(str, sorted(set([i,2,1]))) )}}});"),
]


def _java_test_harness(test_source: str) -> str:
    checks = []
    for line in test_source.splitlines():
        expression = line.strip()
        if not expression.startswith("assert "):
            raise ValueError(f"Unexpected Java test statement: {line}")
        expression = expression[len("assert "):].rstrip(";")
        expression = expression.replace("solve(", "Solution.solve(")
        checks.append(f"        check({expression});")
    return (
        "class SolutionTest {\n"
        "    private static void check(boolean condition) {\n"
        "        if (!condition) throw new AssertionError(\"Reference test failed\");\n"
        "    }\n"
        "    public static void main(String[] args) {\n"
        + "\n".join(checks)
        + "\n    }\n"
        "}\n"
    )


def generate_records() -> list[dict]:
    rows = []
    for language, templates in (("Python", PY + PY_EXTRA), ("JavaScript", JS + JS_EXTRA), ("Java", JAVA + JAVA_EXTRA)):
        for name, description, solution, test_fn in templates:
            for i in range(100):
                tests = test_fn(i)
                if language == "Java":
                    solution_text = "class Solution {\n    " + solution + "\n}"
                    tests_text = _java_test_harness(tests)
                elif language == "JavaScript":
                    solution_text = solution
                    tests_text = 'const assert = require("node:assert/strict");\n' + tests.replace("console.assert(", "assert.ok(")
                else:
                    solution_text = solution
                    tests_text = tests
                text = (
                    f"[LANGUAGE: {language}]\n[TASK]\n{description} Variation {i+1}: "
                    "implement the named operation and satisfy the listed edge-case checks.\n"
                    f"[REFERENCE SOLUTION]\n{solution_text}\n[TESTS]\n{tests_text}[END EXAMPLE]"
                )
                rows.append({
                    "text": text,
                    "language": language,
                    "topic": name,
                    "variant": i + 1,
                    "synthetic_template": True,
                })
    return rows


def write_dataset(output: Path, rows: list[dict]) -> dict[str, int]:
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows),
        encoding="utf-8",
    )
    return {
        language: sum(row["language"] == language for row in rows)
        for language in ("Python", "JavaScript", "Java")
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    rows = generate_records()
    counts = write_dataset(args.output, rows)
    print(f"Wrote {len(rows)} examples: {counts} to {args.output}")


if __name__ == "__main__":
    main()
