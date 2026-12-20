// Winter short shot table (storyboard v3): shot n runs a..b seconds; say = the narration span it carries.
export type WShot = { n: number; a: number; b: number; say: [number, number]; line: string };
export const WSHOTS: WShot[] = [
{
"n": 1,
"a": 0.0,
"say": [
0.0,
1.92
],
"line": "On the first freezing morning of the year,",
"b": 2.02
},
{
"n": 2,
"a": 2.02,
"say": [
2.14,
4.62
],
"line": "every car in this town said it had a flat tire.",
"b": 5.0
},
{
"n": 3,
"a": 5.0,
"say": [
5.12,
5.9
],
"line": "All of them.",
"b": 6.16
},
{
"n": 4,
"a": 6.16,
"say": [
6.28,
6.78
],
"line": "At once.",
"b": 7.06
},
{
"n": 5,
"a": 7.06,
"say": [
7.18,
10.24
],
"line": "You see, warning lights came on in every driveway.",
"b": 10.68
},
{
"n": 6,
"a": 10.68,
"say": [
10.8,
13.78
],
"line": "And the only mechanic in town opened his garage",
"b": 13.78
},
{
"n": 7,
"a": 13.78,
"say": [
13.78,
15.36
],
"line": "to a line around the block.",
"b": 15.6
},
{
"n": 8,
"a": 15.6,
"say": [
15.72,
16.14
],
"line": "Air fill.",
"b": 16.22
},
{
"n": 9,
"a": 16.22,
"say": [
16.34,
17.4
],
"line": "Twenty dollars a tire.",
"b": 17.72
},
{
"n": 10,
"a": 17.72,
"say": [
17.84,
19.28
],
"line": "By lunch, he'd bought a boat.",
"b": 19.5
},
{
"n": 11,
"a": 19.5,
"say": [
19.62,
20.52
],
"line": "Next frosty morning?",
"b": 20.86
},
{
"n": 12,
"a": 20.86,
"say": [
20.98,
23.04
],
"line": "Same thing. Every car. Every light.",
"b": 23.18
},
{
"n": 13,
"a": 23.18,
"say": [
23.3,
26.34
],
"line": "The sheriff was sure someone was slashing tires at night.",
"b": 26.34
},
{
"n": 14,
"a": 26.34,
"say": [
26.34,
29.22
],
"line": "So he hid by the parking lot with a flashlight,",
"b": 29.22
},
{
"n": 15,
"a": 29.22,
"say": [
29.22,
30.54
],
"line": "and caught nobody.",
"b": 30.84
},
{
"n": 16,
"a": 30.84,
"say": [
30.96,
31.5
],
"line": "By sunrise,",
"b": 31.78
},
{
"n": 17,
"a": 31.78,
"say": [
31.9,
33.56
],
"line": "his own tire light was on.",
"b": 33.68
},
{
"n": 18,
"a": 33.68,
"say": [
33.8,
36.54
],
"line": "So he checked his tires at midnight, and again at dawn.",
"b": 37.06
},
{
"n": 19,
"a": 37.06,
"say": [
37.18,
37.72
],
"line": "No hole.",
"b": 38.04
},
{
"n": 20,
"a": 38.04,
"say": [
38.16,
38.72
],
"line": "No nail.",
"b": 38.78
},
{
"n": 21,
"a": 38.78,
"say": [
38.9,
39.76
],
"line": "Just less pressure.",
"b": 39.96
},
{
"n": 22,
"a": 39.96,
"say": [
40.08,
41.4
],
"line": "So, why does this keep happening?",
"b": 41.8
},
{
"n": 23,
"a": 41.8,
"say": [
41.92,
43.86
],
"line": "Well, it's called Gay-Lussac's law.",
"b": 44.08
},
{
"n": 24,
"a": 44.08,
"say": [
44.2,
45.62
],
"line": "Cold air pushes softer.",
"b": 46.14
},
{
"n": 25,
"a": 46.14,
"say": [
46.26,
48.52
],
"line": "For every ten degrees Fahrenheit colder,",
"b": 48.86
},
{
"n": 26,
"a": 48.86,
"say": [
48.98,
51.7
],
"line": "a tire loses about one PSI,",
"b": 51.7
},
{
"n": 27,
"a": 51.7,
"say": [
51.7,
53.84
],
"line": "and the car thinks it's going flat.",
"b": 53.84
},
{
"n": 28,
"a": 53.84,
"say": [
53.84,
54.86
],
"line": "When spring came,",
"b": 55.16
},
{
"n": 29,
"a": 55.16,
"say": [
55.28,
57.2
],
"line": "every tire in town fixed itself.",
"b": 57.44
},
{
"n": 30,
"a": 57.44,
"say": [
57.56,
58.28
],
"line": "And the mechanic?",
"b": 58.62
},
{
"n": 31,
"a": 58.62,
"say": [
58.74,
59.92
],
"line": "He named his boat, Winter.",
"b": 60.6
}
];
export const ws = (n: number) => WSHOTS[n - 1];
