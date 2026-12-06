import type { MarketArticle } from "./articles";

export type ArchiveItem=Pick<MarketArticle,"slug"|"date"|"category"|"title"|"summary">&{searchText:string};

export function toArchiveItem(article:MarketArticle):ArchiveItem {
  const {slug,date,category,title,summary,sections,sources}=article;
  return {slug,date,category,title,summary,searchText:[...sections.flatMap(({heading,body})=>[heading,body]),...sources.map(({name})=>name)].join(" ")};
}

export function filterMarketArchive(articles:ArchiveItem[],filters:{query:string,category:string,month:string}):ArchiveItem[] {
  const query=filters.query.trim().toLowerCase();
  return articles.filter(a=>(!filters.category||a.category===filters.category)&&(!filters.month||a.date.startsWith(filters.month))&&[a.title,a.summary,a.category,a.date,a.searchText].join(" ").toLowerCase().includes(query));
}
