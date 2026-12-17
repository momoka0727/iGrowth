// Each character is a single pixel. Keep artwork and palette independent.
export const colors: Record<string, string> = {
  '#': '#4b352c',
  o: '#935032',
  a: '#ed813d',
  y: '#ffbf35',
  Y: '#ffe16a',
  w: '#fff9df',
  W: '#fffefa',
  r: '#e85448',
  R: '#ff8270',
  p: '#f69aa4',
  P: '#ffd1be',
  g: '#8ed043',
  G: '#4f9d42',
  L: '#ceef6c',
  b: '#6caedf',
  B: '#b6e4ff',
  v: '#ab88e6',
  V: '#ddc7ff',
  t: '#c07a44',
  T: '#efb474',
  s: '#e7d3b4',
}
export const designs = {
  seed: `
............######
..........##LLLLg#
.........#LLggggg#
.........#LggggGG#
.#####..#ggggGGG#.
#LLLgg###ggGGG##..
#Lggggg##GG###....
#ggggGG###........
.#GGGG##g#........
..#####.g#........
.......#G#........
....####G####.....
..##TTTTTTTtt##...
.#TTTTTTTtttttt#..
#TTTTTttttttoooo#.
#################.`,
  fire: `
......##.......
......#r##.....
.....#rRr#.....
.....#rRRr#....
..#.#rRaar#....
.#r##Raaaar#.#.
.#rRRaaaaaar#r#
#rRaaaYyaaaarr#
#raaaYYyyaaaRr#
#raaYwwYyyaaar#
#rayYwwYYyaaar#
.#ayYwwYYyaar#.
.#rayYYYyaar#..
..##ayyyaa##...
....######.....`,
  flag: `
.##.............
#yy####.........
#yy#RRr###...##.
.##RRRRrr####r#.
.##RRRRRrrrrrr#.
.##RrrRRRrrrRr#.
.##rr###Rrrrrr#.
.####...##rr##..
.##.......##....
.##.............
.##.............
.##.............
.##.............
.##.............`,
  shine: `
...#...
..#Y#..
.#wYy#.
#wwYyy#
.#yYy#.
..#y#..
...#...`,
  star: `
.......###.......
......#wYy#......
......#YYy#......
.....#wYYYy#.....
.####wYYYYYy####.
#wYYYYYYYYYYYYyy#
#YYYYYYYYYYYYYyy#
.#YY#YYYYY#YYyy#.
..#Y#YYYYY#Yyy#..
...#YYYYYYYYy#...
...#YYYYYYYYy#...
..#YYYYYyYYYyy#..
..#YYyy###yyyy#..
..#yy##...##yy#..
..###.......###..`,
  heart: `
.###..###.
#Rrr##rrr#
#rWrrrrrr#
#rrrrrrrr#
.#rrrrrr#.
..#rrrr#..
...#rr#...
....##....`,
  clipboard: `
......####......
.....#swws#.....
..###sw##ws###..
.#Ta#wwwww#ya#..
.#Ty#######Ta#..
.#Twwwwwwwwwt#..
.#TwGGw####wt#..
.#Twwwwwwwwwt#..
.#TwGGw####wt#..
.#Twwwwwwwwwt#..
.#TwGGw###wwt#..
.#Twwwwwwwwwt#..
.#Twwwwwwwwwt#..
.#Taaaaaaaaat#..
..###########...`,
  home: `
.......##........
......#RR#.......
.....#Rrr#..###..
....#Rrrrr##Ts#..
...#Rrrrarr#Ts#..
..#Rrrrrrrrr#s#..
.#Rrrrr#rrrrr##..
#Rrrr##w##rrrrr#.
.####wwwww#####..
..#wwwwwwwwww#...
..#w##ww####w#...
..#w#Bww#tT#w#...
..#w##ww#yt#w#...
..#sssss#tt#s#...
..############...`,
  calendar: `
...##......##...
..#ss#....#ss#..
.##ss######ss##.
#RR##RRRRRR##Rr#
#Rrrrrrrrrrrrrr#
################
#WWWWWWWWWWWWws#
#WW##WW##WW##ws#
#WWWWWWWWWWWWws#
#WW##WW##WWrrws#
#WWWWWWWWWWWWws#
#WW##WW##WW##ws#
#WWWWWWWWWWWWws#
#ssssssssssssss#
.##############.`,
  timer: `
..###..###..###..
.#RRr##TTT##RRr#.
#RRrr#######Rrrr#
#Rrr#ByyyyyB#rrr#
.###BWWWWWWWB###.
..#BWWW#WWWWWB#..
.#BWWWW#WWWWWWB#.
.#BWWWW#WWWWWWB#.
.#BW#WW###WW#WB#.
.#BWWWWWWW#WWWB#.
.#bWWWWWWWWWWBb#.
..#bWWW#WWWWBb#..
...#bBWWWWBBb#...
..#t#########t#..
..##.........##..`,
  paw: `
....##....##.....
...#Pp#..#Pp#....
...#pp#..#pp#....
.##.##....##.##..
#Pp#........#Pp#.
#pp#..####..#pp#.
.##..#Pppp#..##..
....#Pppppp#.....
...#Pppppppp#....
..#Pppppppppp#...
..#pppppppppp#...
..#pppp##pppp#...
...####..####....`,
  chart: `
............###..
...........#LLg#.
...........#ggG#.
......####.#ggG#.
.....#BBBb##ggG#.
.....#BBbb##ggG#.
.###.#BBbb##ggG#.
#YYy##BBbb##ggG#.
#Yyy##BBbb##ggG#.
#Yyy##BBbb##ggG#.
#Yyy##BBbb##ggG#.
#yya##bbbb##GGG#.
################.`,
  tomato: `
.......##.......
....###g#..##...
...#gg#g###g#...
....##ggggG#....
..##r#G#G##r##..
.#RR#G#r#G#Rrr#.
#RRR##RRR#rrrrr#
#RWWRRRRrrrrrrr#
#RWRRRRrrrrrrrr#
#RRRRrrrrrrrrro#
#Rrrrrrrrrrrrro#
.#rrrrrrrrrrro#.
.#rrrrrrrrrroo#.
..##rooooooo##..
....########....`,
  flower: `
.....###.....
....#Www#....
..##WWww##...
.#WWWwwwww#..
.#WW#yy#ww#..
..##yyyy##...
..#wwyyww#...
..#wwwwww#...
...##ww##....
.##..##..##..
#gg##G##gg#..
.#GG#G#GG#...
..#######....`,
  book: `
...#########.
..#WWWwwww#w#
.##########b#
#BBBBBBBBb#b#
#BWWWWWBBb#b#
#BBBBBBBBb#b#
#BBBBBBBBb#b#
#BBBBBBBBb#b#
#BBBBBBBBb#b#
#bbbbbbbbb##.
###########..`,
}
export type Motif = keyof typeof designs

export function pixelPaths(rows: string[]) {
  const paths: Record<string, string> = {}
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x]
      if (key === '.' || key === ' ') continue
      let w = 1
      while (row[x + w] === key) w++
      paths[key] = (paths[key] ?? '') + 'M' + x + ' ' + y + 'h' + w + 'v1h-' + w + 'z'
      x += w - 1
    }
  })
  return { width: Math.max(...rows.map((r) => r.length)), height: rows.length, paths }
}

export function iconPixels(name: Motif) {
  return pixelPaths(designs[name].trim().split('\n'))
}
