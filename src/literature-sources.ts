/** The literature sources' names, apart from the search so the Inspector can name them without loading it. */
import type {RecordedSource} from './literature-query.js';
export const SOURCE_NAMES:Record<RecordedSource,string>={openalex:'OpenAlex','europe-pmc':'Europe PMC',pmc:'PubMed Central',
  'semantic-scholar':'Semantic Scholar'};
