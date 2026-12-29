import { formatAmount, unitName, type Amount } from './amounts.ts';
import type { Language } from './language.ts';
import type { TermMatch } from './recipe.ts';
import { timeSymbol } from './steps.ts';

const ENGLISH_COUNTED = [
	['clove', 'cloves'],
	['pinch', 'pinches']
];

function englishAmount(amount: Amount): string {
	const forms = ENGLISH_COUNTED.find((forms) => forms.includes(amount.unit.toLowerCase()));
	const last = amount.values.at(-1);
	if (!forms || last === undefined) return formatAmount(amount);
	return formatAmount({ ...amount, unit: forms[last > 1 ? 1 : 0] });
}

// One time zone, so the server and the browser write the same day.
const DATE_FORMAT = { dateStyle: 'long', timeZone: 'Europe/Ljubljana' } as const;
const englishDate = new Intl.DateTimeFormat('en', DATE_FORMAT);

const en = {
	languageName: 'English',

	cookbookTitle: 'Crumb cookbook',
	searchRecipes: 'Search recipes',
	searchHint: 'Search recipes or ingredients',
	searchHelp: 'Or list what you have: chicken, leek, cream',
	ingredientsFound: ({ found, missing }: TermMatch) =>
		missing.length
			? `Has ${found} of ${found + missing.length}. Without: ${missing.join(', ')}`
			: `Has all ${found}`,
	noMatches: (query: string) => `No recipes match “${query}”.`,
	noRecipes: 'No recipes yet. Ask ChatGPT to save one with Cookbook.',
	recipeNotFound: 'Recipe not found',
	pageNotFound: 'Page not found',
	notFoundHelp: 'The address may be wrong, or the page was removed.',
	somethingWrong: 'Something went wrong',
	somethingWrongHelp: 'Crumb could not open this page. Try again in a moment.',
	switchTheme: 'Switch between light and dark',
	searchingNamesOnly: 'Crumb can’t be reached, so this only searches recipe names.',
	noConnection: 'No connection',
	pageNotSaved:
		'This page isn’t saved on this device. Connect to the internet and try again, or pick a saved recipe.',
	tryAgain: 'Try again',

	allRecipes: 'All recipes',
	waysToRead: 'Ways to read this recipe',
	recipe: 'Recipe',
	chart: 'Chart',
	cook: 'Cook',
	startOver: 'Start over',
	print: 'Print or save PDF',
	makes: 'Makes',
	takes: 'Takes',
	equipment: 'You’ll need',
	shoppingList: 'Shopping list',
	plusMore: (amount: string) => `${amount}, plus more`,
	notes: 'Notes',
	photos: 'Photos',
	tags: 'Tags',
	openPhoto: 'Open full size',
	chartOf: (section: string) => `${section} chart`,
	amountStays: (servings: number) =>
		`An amount in this step can’t change. It is for ${en.servings(servings)}, in the original units.`,
	someAmountsStay: (servings: number) =>
		`Some steps in this recipe have amounts that can’t change. Those are for ${en.servings(servings)}, in the original units. The ingredient lists are right.`,

	servingsLabel: 'Servings',
	fewerServings: 'Fewer servings',
	moreServings: 'More servings',
	servings: (count: number): string => `${count} ${count === 1 ? 'serving' : 'servings'}`,
	units: 'Units',
	originalUnits: 'Original units',
	metric: 'Metric',
	imperial: 'Imperial',
	/** `inStep` is for an amount inside a sentence, where some languages need another form. */
	amount: (amount: Amount, _inStep?: boolean): string => englishAmount(amount),

	cookHeading: (title: string) => `Cook ${title}`,
	stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
	ingredientsFor: (section: string) => `Ingredients for ${section}`,
	photosOf: (section: string) => `Photos for ${section}`,
	noSteps: 'This recipe has no steps yet.',
	close: 'Close',
	back: 'Back',
	nextStep: 'Next step',
	finish: 'Finish',

	timers: 'Timers',
	startATimer: 'Start a timer',
	startTimer: 'Start timer',
	timerRunning: 'Timer running',
	timeIsUp: 'Time’s up',
	pause: 'Pause',
	resume: 'Resume',
	addMinute: '+1 min',
	stop: 'Stop',
	cancel: 'Cancel',

	myNotes: 'My cooking notes',
	onlyYouSee: 'Only you see these.',
	addNote: 'Add a note',
	howWasIt: 'How did it turn out?',
	rating: 'Rating',
	stars: (count: number) => `${count} ${count === 1 ? 'star' : 'stars'}`,
	clearRating: 'Clear',
	noteText: 'Note',
	noteHint: 'What would you change next time?',
	saveNote: 'Save note',
	skip: 'Skip',
	edit: 'Edit',
	delete: 'Delete',
	deleteNoteQuestion: 'Delete this note?',
	notSentYet: 'Only on this device so far',
	noteNotSaved: 'This device could not save the note. Copy the text and try again.',

	versions: (count: number) => `Versions (${count})`,
	version: (version: number) => `Version ${version}`,
	/** At the end of a list, after a comma. */
	inVersion: (version: number) => `version ${version}`,
	firstVersion: 'The first version',
	newestVersion: 'the newest',
	olderVersion: (version: number, since: string) =>
		`This is an older version: version ${version}, from ${since}.`,
	openNewest: 'Open the newest',
	date: (date: string): string => englishDate.format(new Date(date)),

	logIn: 'Log in',
	logOut: 'Log out',
	loggedIn: 'You are logged in',
	loginHelp: 'For the owner of this cookbook, to keep private cooking notes.',
	loggedInHelp:
		'You can rate recipes and write notes. Logging out removes them from this device only.',
	password: 'Password',
	wrongPassword: 'That password is wrong.',
	tooManyTries: 'Too many tries. Wait a minute and try again.',
	loginFailed: 'Crumb can’t be reached. Try again in a moment.',
	logoutFailed: 'Crumb can’t be reached or a note is not sent yet, so you are still logged in.',
	loginRanOut: 'Your login ran out. New notes stay on this device until you log in again.'
};

export type Messages = typeof en;

const slovenianDate = new Intl.DateTimeFormat('sl', DATE_FORMAT);
const slovenianPlural = new Intl.PluralRules('sl');

/** 1 porcija, 2 porciji, 3 porcije, 5 porcij. */
function plural(count: number, one: string, two: string, few: string, other: string): string {
	return { one, two, few, other, zero: other, many: other }[slovenianPlural.select(count)];
}

/** Za 1 porcijo, 2 porciji, 3 porcije, 5 porcij. */
function forServings(count: number): string {
	return `${count} ${plural(count, 'porcijo', 'porciji', 'porcije', 'porcij')}`;
}

interface UnitForms {
	/** The forms after 1, 2, 3 and 5. */
	counts: [string, string, string, string];
	/** After a fraction, such as ½. */
	part: string;
	/** After 1 and 3 in a sentence such as "Dodaj 1 žlico". */
	inStep?: { one?: string; few?: string };
}

const SLOVENIAN_UNITS: Record<string, UnitForms> = {
	tsp: {
		counts: ['žlička', 'žlički', 'žličke', 'žličk'],
		part: 'žličke',
		inStep: { one: 'žličko' }
	},
	tbsp: { counts: ['žlica', 'žlici', 'žlice', 'žlic'], part: 'žlice', inStep: { one: 'žlico' } },
	cup: {
		counts: ['skodelica', 'skodelici', 'skodelice', 'skodelic'],
		part: 'skodelice',
		inStep: { one: 'skodelico' }
	},
	pinch: {
		counts: ['ščepec', 'ščepca', 'ščepci', 'ščepcev'],
		part: 'ščepca',
		inStep: { few: 'ščepce' }
	},
	clove: {
		counts: ['strok', 'stroka', 'stroki', 'strokov'],
		part: 'stroka',
		inStep: { few: 'stroke' }
	},
	day: { counts: ['dan', 'dneva', 'dni', 'dni'], part: 'dneva' }
};

const UNIT_PLURALS: Record<string, string> = { pinches: 'pinch', cloves: 'clove', days: 'day' };

function slovenianAmount(amount: Amount, inStep = false): string {
	const name = unitName(amount.unit);
	const key = name.toLowerCase();
	const forms = SLOVENIAN_UNITS[UNIT_PLURALS[key] ?? key];
	const text = amount.values.length ? amount.text.replaceAll('.', ',') : amount.text;
	if (!forms || (text && !amount.values.length)) {
		return formatAmount({ ...amount, text, unit: timeSymbol(name) ?? name });
	}
	const [one, two, few, other] = forms.counts;
	// The number right before the unit decides: 2–3 žlice. No number at all reads as one.
	const last = text ? text.split('–').at(-1)! : '1';
	const unit = /^\d+$/.test(last)
		? plural(
				Number(last),
				(inStep && forms.inStep?.one) || one,
				two,
				(inStep && forms.inStep?.few) || few,
				other
			)
		: forms.part;
	return formatAmount({ ...amount, text, unit });
}

const sl: Messages = {
	languageName: 'Slovenščina',

	cookbookTitle: 'Kuharska knjiga Crumb',
	searchRecipes: 'Išči po receptih',
	searchHint: 'Išči recepte ali sestavine',
	searchHelp: 'Ali naštej, kaj imaš: piščanec, por, smetana',
	ingredientsFound: ({ found, missing }) =>
		missing.length
			? `Ima ${found} od ${found + missing.length}. Brez: ${missing.join(', ')}`
			: `Ima vse (${found})`,
	noMatches: (query) => `Ni receptov za »${query}«.`,
	noRecipes: 'Receptov še ni. Prosi ChatGPT, naj kakšnega shrani z aplikacijo Cookbook.',
	recipeNotFound: 'Tega recepta ni mogoče najti',
	pageNotFound: 'Te strani ni mogoče najti',
	notFoundHelp: 'Naslov je morda napačen ali pa je bila stran odstranjena.',
	somethingWrong: 'Nekaj je šlo narobe',
	somethingWrongHelp: 'Crumb te strani ni mogel odpreti. Čez trenutek poskusi znova.',
	switchTheme: 'Preklopi med svetlim in temnim videzom',
	searchingNamesOnly: 'Crumb ni dosegljiv, zato iskanje deluje samo po imenih receptov.',
	noConnection: 'Ni povezave',
	pageNotSaved:
		'Ta stran ni shranjena v tej napravi. Poveži se z internetom in poskusi znova ali izberi shranjen recept.',
	tryAgain: 'Poskusi znova',

	allRecipes: 'Vsi recepti',
	waysToRead: 'Načini prikaza recepta',
	recipe: 'Recept',
	chart: 'Tabela',
	cook: 'Kuhanje',
	startOver: 'Začni znova',
	print: 'Natisni ali shrani PDF',
	makes: 'Količina:',
	takes: 'Čas:',
	equipment: 'Pripomočki:',
	shoppingList: 'Nakupovalni seznam',
	plusMore: (amount) => `${amount} in še malo`,
	notes: 'Opombe',
	photos: 'Fotografije',
	tags: 'Oznake',
	openPhoto: 'Odpri v polni velikosti',
	chartOf: (section) => `Tabela: ${section}`,
	amountStays: (count) =>
		`Količine v tem koraku ni mogoče preračunati. Navedena je za ${forServings(count)} in v izvirnih enotah.`,
	someAmountsStay: (count) =>
		`Nekaterih količin v korakih ni mogoče preračunati. Navedene so za ${forServings(count)} in v izvirnih enotah. Količine na seznamih sestavin so pravilne.`,

	servingsLabel: 'Število porcij',
	fewerServings: 'Manj porcij',
	moreServings: 'Več porcij',
	servings: (count) => `${count} ${plural(count, 'porcija', 'porciji', 'porcije', 'porcij')}`,
	units: 'Merske enote',
	originalUnits: 'Izvirne enote',
	metric: 'Metrične',
	imperial: 'Imperialne',
	amount: slovenianAmount,

	cookHeading: (title) => `Kuhanje: ${title}`,
	stepOf: (step, total) => `Korak ${step} od ${total}`,
	ingredientsFor: (section) => `Sestavine: ${section}`,
	photosOf: (section) => `Fotografije: ${section}`,
	noSteps: 'Ta recept še nima korakov.',
	close: 'Zapri',
	back: 'Nazaj',
	nextStep: 'Naslednji korak',
	finish: 'Končaj',

	timers: 'Časovniki',
	startATimer: 'Zaženi časovnik',
	startTimer: 'Zaženi časovnik',
	timerRunning: 'Časovnik teče',
	timeIsUp: 'Čas je potekel',
	pause: 'Premor',
	resume: 'Nadaljuj',
	addMinute: '+1 min',
	stop: 'Izklopi',
	cancel: 'Prekliči',

	myNotes: 'Moji zapiski',
	onlyYouSee: 'Vidiš jih samo ti.',
	addNote: 'Dodaj zapisek',
	howWasIt: 'Kako je uspelo?',
	rating: 'Ocena',
	stars: (count) => `${count} ${plural(count, 'zvezdica', 'zvezdici', 'zvezdice', 'zvezdic')}`,
	clearRating: 'Počisti',
	noteText: 'Zapisek',
	noteHint: 'Kaj naj bo naslednjič drugače?',
	saveNote: 'Shrani zapisek',
	skip: 'Preskoči',
	edit: 'Uredi',
	delete: 'Izbriši',
	deleteNoteQuestion: 'Izbrišem ta zapisek?',
	notSentYet: 'Zaenkrat samo na tej napravi',
	noteNotSaved: 'Zapiska ni bilo mogoče shraniti na to napravo. Kopiraj besedilo in poskusi znova.',

	versions: (count) => `Različice (${count})`,
	version: (version) => `Različica ${version}`,
	inVersion: (version) => `različica ${version}`,
	firstVersion: 'Prva različica',
	newestVersion: 'najnovejša',
	olderVersion: (version, since) => `To je starejša različica: različica ${version}, ${since}.`,
	openNewest: 'Odpri najnovejšo',
	date: (date) => slovenianDate.format(new Date(date)),

	logIn: 'Prijava',
	logOut: 'Odjava',
	loggedIn: 'Prijava je uspela',
	loginHelp: 'Za lastnika te kuharice, za zasebne zapiske o kuhanju.',
	loggedInHelp: 'Recepte lahko oceniš in dodaš zapiske. Odjava jih odstrani samo s te naprave.',
	password: 'Geslo',
	wrongPassword: 'Geslo ni pravo.',
	tooManyTries: 'Preveč poskusov. Počakaj minuto in poskusi znova.',
	loginFailed: 'Crumb ni dosegljiv. Čez trenutek poskusi znova.',
	logoutFailed: 'Crumb ni dosegljiv ali pa kakšen zapisek še ni poslan, zato odjava ni uspela.',
	loginRanOut: 'Prijava je potekla. Novi zapiski ostanejo na tej napravi do naslednje prijave.'
};

export const messages: Record<Language, Messages> = { en, sl };
