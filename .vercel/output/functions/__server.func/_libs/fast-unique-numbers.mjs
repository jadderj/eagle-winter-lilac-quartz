import { n as __esmMin } from "../_runtime.mjs";
//#region node_modules/fast-unique-numbers/build/es2019/factories/add-unique-number.js
var createAddUniqueNumber;
var init_add_unique_number = __esmMin((() => {
	createAddUniqueNumber = (generateUniqueNumber) => {
		return (set) => {
			const number = generateUniqueNumber(set);
			set.add(number);
			return number;
		};
	};
}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/factories/cache.js
var createCache;
var init_cache = __esmMin((() => {
	createCache = (lastNumberWeakMap) => {
		return (collection, nextNumber) => {
			lastNumberWeakMap.set(collection, nextNumber);
			return nextNumber;
		};
	};
}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/factories/generate-unique-number.js
var MAX_SAFE_INTEGER, TWO_TO_THE_POWER_OF_TWENTY_NINE, TWO_TO_THE_POWER_OF_THIRTY, createGenerateUniqueNumber;
var init_generate_unique_number = __esmMin((() => {
	MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER === void 0 ? 9007199254740991 : Number.MAX_SAFE_INTEGER;
	TWO_TO_THE_POWER_OF_TWENTY_NINE = 536870912;
	TWO_TO_THE_POWER_OF_THIRTY = TWO_TO_THE_POWER_OF_TWENTY_NINE * 2;
	createGenerateUniqueNumber = (cache, lastNumberWeakMap) => {
		return (collection) => {
			const lastNumber = lastNumberWeakMap.get(collection);
			let nextNumber = lastNumber === void 0 ? collection.size : lastNumber < TWO_TO_THE_POWER_OF_THIRTY ? lastNumber + 1 : 0;
			if (!collection.has(nextNumber)) return cache(collection, nextNumber);
			if (collection.size < TWO_TO_THE_POWER_OF_TWENTY_NINE) {
				while (collection.has(nextNumber)) nextNumber = Math.floor(Math.random() * TWO_TO_THE_POWER_OF_THIRTY);
				return cache(collection, nextNumber);
			}
			if (collection.size > MAX_SAFE_INTEGER) throw new Error("Congratulations, you created a collection of unique numbers which uses all available integers!");
			while (collection.has(nextNumber)) nextNumber = Math.floor(Math.random() * MAX_SAFE_INTEGER);
			return cache(collection, nextNumber);
		};
	};
}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/add-unique-number-factory.js
var init_add_unique_number_factory = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/add-unique-number-function.js
var init_add_unique_number_function = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/cache-factory.js
var init_cache_factory = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/cache-function.js
var init_cache_function = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/generate-unique-number-factory.js
var init_generate_unique_number_factory = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/generate-unique-number-function.js
var init_generate_unique_number_function = __esmMin((() => {}));
//#endregion
//#region node_modules/fast-unique-numbers/build/es2019/types/index.js
var init_types = __esmMin((() => {
	init_add_unique_number_factory();
	init_add_unique_number_function();
	init_cache_factory();
	init_cache_function();
	init_generate_unique_number_factory();
	init_generate_unique_number_function();
})), LAST_NUMBER_WEAK_MAP, cache, generateUniqueNumber;
var init_module = __esmMin((() => {
	init_add_unique_number();
	init_cache();
	init_generate_unique_number();
	init_types();
	LAST_NUMBER_WEAK_MAP = /* @__PURE__ */ new WeakMap();
	cache = createCache(LAST_NUMBER_WEAK_MAP);
	generateUniqueNumber = createGenerateUniqueNumber(cache, LAST_NUMBER_WEAK_MAP);
	createAddUniqueNumber(generateUniqueNumber);
}));
//#endregion
export { init_module as n, generateUniqueNumber as t };
