// Winter short shot table (storyboard v3): shot n runs a..b seconds; say = the narration span it carries.
export type WShot = { n: number; a: number; b: number; say: [number, number]; line: string };
export const WSHOTS: WShot[] = [
{
"n": 1,
"a": 0.0,
"say": [
0.0,
1.72
],
"line": "On the first freezing morning of the year,",
"b": 1.74
},
{
"n": 2,
"a": 1.74,
"say": [
1.84,
4.2
],
"line": "every car in this town said it had a flat tire.",
"b": 4.5
},
{
"n": 3,
"a": 4.5,
"say": [
4.6,
5.22
],
"line": "All of them.",
"b": 5.3
},
{
"n": 4,
"a": 5.3,
"say": [
5.4,
5.84
],
"line": "At once.",
"b": 6.48
},
{
"n": 5,
"a": 6.48,
"say": [
6.58,
9.38
],
"line": "You see, warning lights came on in every driveway.",
"b": 9.54
},
{
"n": 6,
"a": 9.54,
"say": [
9.64,
12.3
],
"line": "And the only mechanic in town opened his garage",
"b": 12.2
},
{
"n": 7,
"a": 12.2,
"say": [
12.3,
13.72
],
"line": "to a line around the block.",
"b": 14.1
},
{
"n": 8,
"a": 14.1,
"say": [
14.2,
14.58
],
"line": "Air fill.",
"b": 14.62
},
{
"n": 9,
"a": 14.62,
"say": [
14.72,
15.58
],
"line": "Twenty dollars a tire.",
"b": 15.86
},
{
"n": 10,
"a": 15.86,
"say": [
15.96,
17.04
],
"line": "By lunch, he'd bought a boat.",
"b": 17.52
},
{
"n": 11,
"a": 17.52,
"say": [
17.62,
18.44
],
"line": "Next frosty morning?",
"b": 18.66
},
{
"n": 12,
"a": 18.66,
"say": [
18.76,
20.62
],
"line": "Same thing. Every car. Every light.",
"b": 20.98
},
{
"n": 13,
"a": 20.98,
"say": [
21.08,
24.0
],
"line": "The sheriff was sure someone was slashing tires at night.",
"b": 24.12
},
{
"n": 14,
"a": 24.12,
"say": [
24.22,
26.44
],
"line": "So he hid by the parking lot with a flashlight,",
"b": 26.34
},
{
"n": 15,
"a": 26.34,
"say": [
26.44,
27.56
],
"line": "and caught nobody.",
"b": 27.98
},
{
"n": 16,
"a": 27.98,
"say": [
28.08,
28.94
],
"line": "By sunrise,",
"b": 29.12
},
{
"n": 17,
"a": 29.12,
"say": [
29.22,
30.42
],
"line": "his own tire light was on.",
"b": 30.72
},
{
"n": 18,
"a": 30.72,
"say": [
30.82,
33.3
],
"line": "So he checked his tires at midnight, and again at dawn.",
"b": 33.62
},
{
"n": 19,
"a": 33.62,
"say": [
33.72,
34.12
],
"line": "No hole.",
"b": 34.28
},
{
"n": 20,
"a": 34.28,
"say": [
34.38,
34.86
],
"line": "No nail.",
"b": 34.92
},
{
"n": 21,
"a": 34.92,
"say": [
35.02,
35.74
],
"line": "Just less pressure.",
"b": 36.36
},
{
"n": 22,
"a": 36.36,
"say": [
36.46,
37.68
],
"line": "So, why does this keep happening?",
"b": 37.98
},
{
"n": 23,
"a": 37.98,
"say": [
38.08,
39.66
],
"line": "Well, it's called Gay-Lussac's law.",
"b": 40.12
},
{
"n": 24,
"a": 40.12,
"say": [
40.22,
41.7
],
"line": "Cold air pushes softer.",
"b": 42.02
},
{
"n": 25,
"a": 42.02,
"say": [
42.12,
44.18
],
"line": "For every ten degrees Fahrenheit colder,",
"b": 44.32
},
{
"n": 26,
"a": 44.32,
"say": [
44.42,
46.78
],
"line": "a tire loses about one PSI,",
"b": 46.98
},
{
"n": 27,
"a": 46.98,
"say": [
47.08,
48.56
],
"line": "and the car thinks it's going flat.",
"b": 48.92
},
{
"n": 28,
"a": 48.92,
"say": [
49.02,
49.7
],
"line": "When spring came,",
"b": 49.86
},
{
"n": 29,
"a": 49.86,
"say": [
49.96,
51.62
],
"line": "every tire in town fixed itself.",
"b": 51.9
},
{
"n": 30,
"a": 51.9,
"say": [
52.0,
52.62
],
"line": "And the mechanic?",
"b": 52.76
},
{
"n": 31,
"a": 52.76,
"say": [
52.86,
53.74
],
"line": "He named his boat, Winter.",
"b": 54.44
}
];
export const ws = (n: number) => WSHOTS[n - 1];
