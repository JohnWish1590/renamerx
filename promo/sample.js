// The animation and the interactive sample use the same filenames.
export function seriesSample(english) {
  const title = english ? 'House.of.Cards' : '漫长的季节';
  const year = english ? '2013.' : '2023.';
  const prefix = english ? 'S01E' : 'E';
  const specs = english ? '.2160p.H265.15Mbps' : '.2160p.HDR.H265.15Mbps';
  const names = Array.from({ length: english ? 13 : 12 }, (_, i) =>
    title + '.' + prefix + String(i + 1).padStart(2, '0') + '.mkv');
  const firstEpisode = prefix + '01';
  const edited = title + '.' + year + firstEpisode + specs + '.mkv';
  return { title, year, firstEpisode, specs, names, edited };
}
