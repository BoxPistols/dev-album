/** 本文のグラフと同じ式。1人が問題に出会う割合から、n人で見つかる割合を出す */
export const foundRate = (people: number, rate: number) =>
  1 - (1 - rate) ** people;

/** 目標の割合に届く、いちばん少ない人数 */
export function peopleFor(target: number, rate: number): number {
  let people = 1;
  while (foundRate(people, rate) < target) people++;
  return people;
}
