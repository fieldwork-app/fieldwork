/** The literature sources' names, apart from the search so the Inspector can name them without loading it. */
import type {LiteratureSource} from './literature-query.js';
export const SOURCE_NAMES:Record<LiteratureSource,string>={openalex:'OpenAlex','europe-pmc':'Europe PMC','semantic-scholar':'Semantic Scholar'};
