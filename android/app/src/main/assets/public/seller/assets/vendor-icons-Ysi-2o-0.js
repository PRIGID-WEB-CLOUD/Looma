import { n as __toESM, t as __commonJSMin } from "./rolldown-runtime-C78Zp_UF.js";
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils.js
var import_react = /* @__PURE__ */ __toESM(require_react());
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = (0, import_react.forwardRef)(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => (0, import_react.createElement)("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => (0, import_react.createElement)(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = (0, import_react.forwardRef)(({ className, ...props }, ref) => (0, import_react.createElement)(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Building2 = createLucideIcon("building-2", [
	["path", {
		d: "M10 12h4",
		key: "a56b0p"
	}],
	["path", {
		d: "M10 8h4",
		key: "1sr2af"
	}],
	["path", {
		d: "M14 21v-3a2 2 0 0 0-4 0v3",
		key: "1rgiei"
	}],
	["path", {
		d: "M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2",
		key: "secmi2"
	}],
	["path", {
		d: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16",
		key: "16ra0t"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CirclePlus = createLucideIcon("circle-plus", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M8 12h8",
		key: "1wcyev"
	}],
	["path", {
		d: "M12 8v8",
		key: "napkw2"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ExternalLink = createLucideIcon("external-link", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "M10 14 21 3",
		key: "gplh6r"
	}],
	["path", {
		d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
		key: "a6xqqp"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RefreshCw = createLucideIcon("refresh-cw", [
	["path", {
		d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",
		key: "v9h5vc"
	}],
	["path", {
		d: "M21 3v5h-5",
		key: "1q7to0"
	}],
	["path", {
		d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",
		key: "3uifl3"
	}],
	["path", {
		d: "M8 16H3v5",
		key: "1cv678"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldAlert = createLucideIcon("shield-alert", [
	["path", {
		d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
		key: "oel41y"
	}],
	["path", {
		d: "M12 8v4",
		key: "1got3b"
	}],
	["path", {
		d: "M12 16h.01",
		key: "1drbdi"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldCheck = createLucideIcon("shield-check", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShoppingBag = createLucideIcon("shopping-bag", [
	["path", {
		d: "M16 10a4 4 0 0 1-8 0",
		key: "1ltviw"
	}],
	["path", {
		d: "M3.103 6.034h17.794",
		key: "awc11p"
	}],
	["path", {
		d: "M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z",
		key: "o988cm"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Store = createLucideIcon("store", [
	["path", {
		d: "M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5",
		key: "slp6dd"
	}],
	["path", {
		d: "M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244",
		key: "o0xfot"
	}],
	["path", {
		d: "M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05",
		key: "wn3emo"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
// node_modules/react-icons/lib/iconContext.mjs
var DefaultContext = {
	color: void 0,
	size: void 0,
	className: void 0,
	style: void 0,
	attr: void 0
};
var IconContext = import_react.createContext && /*#__PURE__*/ import_react.createContext(DefaultContext);
// node_modules/react-icons/lib/iconBase.mjs
var _excluded = [
	"attr",
	"size",
	"title"
];
function _objectWithoutProperties(e, t) {
	if (null == e) return {};
	var o, r, i = _objectWithoutPropertiesLoose(e, t);
	if (Object.getOwnPropertySymbols) {
		var n = Object.getOwnPropertySymbols(e);
		for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]);
	}
	return i;
}
function _objectWithoutPropertiesLoose(r, e) {
	if (null == r) return {};
	var t = {};
	for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
		if (-1 !== e.indexOf(n)) continue;
		t[n] = r[n];
	}
	return t;
}
function _extends() {
	return _extends = Object.assign ? Object.assign.bind() : function(n) {
		for (var e = 1; e < arguments.length; e++) {
			var t = arguments[e];
			for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]);
		}
		return n;
	}, _extends.apply(null, arguments);
}
function ownKeys(e, r) {
	var t = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var o = Object.getOwnPropertySymbols(e);
		r && (o = o.filter(function(r) {
			return Object.getOwnPropertyDescriptor(e, r).enumerable;
		})), t.push.apply(t, o);
	}
	return t;
}
function _objectSpread(e) {
	for (var r = 1; r < arguments.length; r++) {
		var t = null != arguments[r] ? arguments[r] : {};
		r % 2 ? ownKeys(Object(t), !0).forEach(function(r) {
			_defineProperty(e, r, t[r]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
			Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
		});
	}
	return e;
}
function _defineProperty(e, r, t) {
	return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
function _toPropertyKey(t) {
	var i = _toPrimitive(t, "string");
	return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive(t, r) {
	if ("object" != typeof t || !t) return t;
	var e = t[Symbol.toPrimitive];
	if (void 0 !== e) {
		var i = e.call(t, r || "default");
		if ("object" != typeof i) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === r ? String : Number)(t);
}
function Tree2Element(tree) {
	return tree && tree.map((node, i) => /*#__PURE__*/ import_react.createElement(node.tag, _objectSpread({ key: i }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
	return (props) => /*#__PURE__*/ import_react.createElement(IconBase, _extends({ attr: _objectSpread({}, data.attr) }, props), Tree2Element(data.child));
}
function IconBase(props) {
	var elem = (conf) => {
		var attr = props.attr, size = props.size, title = props.title, svgProps = _objectWithoutProperties(props, _excluded);
		var computedSize = size || conf.size || "1em";
		var className;
		if (conf.className) className = conf.className;
		if (props.className) className = (className ? className + " " : "") + props.className;
		return /*#__PURE__*/ import_react.createElement("svg", _extends({
			stroke: "currentColor",
			fill: "currentColor",
			strokeWidth: "0"
		}, conf.attr, attr, svgProps, {
			className,
			style: _objectSpread(_objectSpread({ color: props.color || conf.color }, conf.style), props.style),
			height: computedSize,
			width: computedSize,
			xmlns: "http://www.w3.org/2000/svg"
		}), title && /*#__PURE__*/ import_react.createElement("title", null, title), props.children);
	};
	return IconContext !== void 0 ? /*#__PURE__*/ import_react.createElement(IconContext.Consumer, null, (conf) => elem(conf)) : elem(DefaultContext);
}
// node_modules/react-icons/md/index.mjs
function MdStar(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" },
				"child": []
			}
		]
	})(props);
}
function MdRadioButtonUnchecked(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8" },
			"child": []
		}]
	})(props);
}
function MdIndeterminateCheckBox(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m-2 10H7v-2h10z" },
			"child": []
		}]
	})(props);
}
function MdCheckBoxOutlineBlank(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 5v14H5V5zm0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdCheckBox(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2m-9 14-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8z" },
			"child": []
		}]
	})(props);
}
function MdStorefront(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m21.9 8.89-1.05-4.37c-.22-.9-1-1.52-1.91-1.52H5.05c-.9 0-1.69.63-1.9 1.52L2.1 8.89c-.24 1.02-.02 2.06.62 2.88.08.11.19.19.28.29V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-6.94c.09-.09.2-.18.28-.28.64-.82.87-1.87.62-2.89m-2.99-3.9 1.05 4.37c.1.42.01.84-.25 1.17-.14.18-.44.47-.94.47-.61 0-1.14-.49-1.21-1.14L16.98 5zM13 5h1.96l.54 4.52c.05.39-.07.78-.33 1.07-.22.26-.54.41-.95.41-.67 0-1.22-.59-1.22-1.31zM8.49 9.52 9.04 5H11v4.69c0 .72-.55 1.31-1.29 1.31-.34 0-.65-.15-.89-.41a1.42 1.42 0 0 1-.33-1.07m-4.45-.16L5.05 5h1.97l-.58 4.86c-.08.65-.6 1.14-1.21 1.14-.49 0-.8-.29-.93-.47-.27-.32-.36-.75-.26-1.17M5 19v-6.03c.08.01.15.03.23.03.87 0 1.66-.36 2.24-.95.6.6 1.4.95 2.31.95.87 0 1.65-.36 2.23-.93.59.57 1.39.93 2.29.93.84 0 1.64-.35 2.24-.95.58.59 1.37.95 2.24.95.08 0 .15-.02.23-.03V19z" },
			"child": []
		}]
	})(props);
}
function MdWorkspacePremium(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M9.68 13.69 12 11.93l2.31 1.76-.88-2.85L15.75 9h-2.84L12 6.19 11.09 9H8.25l2.31 1.84zM20 10c0-4.42-3.58-8-8-8s-8 3.58-8 8c0 2.03.76 3.87 2 5.28V23l6-2 6 2v-7.72A7.96 7.96 0 0 0 20 10m-8-6c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6 2.69-6 6-6" },
			"child": []
		}]
	})(props);
}
function MdShare(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92" },
			"child": []
		}]
	})(props);
}
function MdPublic(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39" },
			"child": []
		}]
	})(props);
}
function MdPersonRemove(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M14 8c0-2.21-1.79-4-4-4S6 5.79 6 8s1.79 4 4 4 4-1.79 4-4m3 2v2h6v-2zM2 18v2h16v-2c0-2.66-5.33-4-8-4s-8 1.34-8 4" },
			"child": []
		}]
	})(props);
}
function MdPersonOutline(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 5.9a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2m0 9c2.97 0 6.1 1.46 6.1 2.1v1.1H5.9V17c0-.64 3.13-2.1 6.1-2.1M12 4C9.79 4 8 5.79 8 8s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4m0 9c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4" },
			"child": []
		}]
	})(props);
}
function MdPersonOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M8.65 5.82a3.999 3.999 0 1 1 5.53 5.53zM20 17.17c-.02-1.1-.63-2.11-1.61-2.62-.54-.28-1.13-.54-1.77-.76zm1.19 4.02L2.81 2.81 1.39 4.22l8.89 8.89c-1.81.23-3.39.79-4.67 1.45A2.97 2.97 0 0 0 4 17.22V20h13.17l2.61 2.61z" },
			"child": []
		}]
	})(props);
}
function MdPersonAdd(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4m-9-2V7H4v3H1v2h3v3h2v-3h3v-2zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4" },
			"child": []
		}]
	})(props);
}
function MdPerson(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4m0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4" },
			"child": []
		}]
	})(props);
}
function MdPeople(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3m-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3m0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5m8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5" },
			"child": []
		}]
	})(props);
}
function MdNotificationsNone(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2m6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5z" },
			"child": []
		}]
	})(props);
}
function MdNotificationsActive(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M7.58 4.08 6.15 2.65C3.75 4.48 2.17 7.3 2.03 10.5h2a8.45 8.45 0 0 1 3.55-6.42m12.39 6.42h2c-.15-3.2-1.73-6.02-4.12-7.85l-1.42 1.43a8.5 8.5 0 0 1 3.54 6.42M18 11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-6 11c.14 0 .27-.01.4-.04.65-.14 1.18-.58 1.44-1.18q.15-.36.15-.78h-4c.01 1.1.9 2 2.01 2" },
			"child": []
		}]
	})(props);
}
function MdNotifications(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": { "d": "M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2m6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1z" },
			"child": []
		}]
	})(props);
}
function MdGroupAdd(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "g",
			"attr": { "fill": "none" },
			"child": [{
				"tag": "path",
				"attr": { "d": "M0 0h24v24H0z" },
				"child": []
			}, {
				"tag": "path",
				"attr": { "d": "M0 0h24v24H0z" },
				"child": []
			}]
		}, {
			"tag": "path",
			"attr": { "d": "M22 9V7h-2v2h-2v2h2v2h2v-2h2V9zM8 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4M8 13c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4M12.51 4.05C13.43 5.11 14 6.49 14 8s-.57 2.89-1.49 3.95C14.47 11.7 16 10.04 16 8s-1.53-3.7-3.49-3.95M16.53 13.83C17.42 14.66 18 15.7 18 17v3h2v-3c0-1.45-1.59-2.51-3.47-3.17" },
			"child": []
		}]
	})(props);
}
function MdGroup(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3m-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3m0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5m8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5" },
			"child": []
		}]
	})(props);
}
function MdEmojiEmotions(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2M8.5 8c.83 0 1.5.67 1.5 1.5S9.33 11 8.5 11 7 10.33 7 9.5 7.67 8 8.5 8M12 18c-2.28 0-4.22-1.66-5-4h10c-.78 2.34-2.72 4-5 4m3.5-7c-.83 0-1.5-.67-1.5-1.5S14.67 8 15.5 8s1.5.67 1.5 1.5-.67 1.5-1.5 1.5" },
			"child": []
		}]
	})(props);
}
function MdSync(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8m0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4z" },
			"child": []
		}]
	})(props);
}
function MdLiveTv(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M21 6h-7.59l3.29-3.29L16 2l-4 4-4-4-.71.71L10.59 6H3a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8a2 2 0 0 0-2-2m0 14H3V8h18zM9 10v8l7-4z" },
			"child": []
		}]
	})(props);
}
function MdEventNote(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M17 10H7v2h10zm2-7h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V8h14zm-5-5H7v2h7z" },
			"child": []
		}]
	})(props);
}
function MdEventAvailable(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16.53 11.06 15.47 10l-4.88 4.88-2.12-2.12-1.06 1.06L10.59 17zM19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V8h14z" },
			"child": []
		}]
	})(props);
}
function MdSubdirectoryArrowRight(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m19 15-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9z" },
			"child": []
		}]
	})(props);
}
function MdRefresh(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M17.65 6.35A7.96 7.96 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" },
			"child": []
		}]
	})(props);
}
function MdPayments(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2m-9-1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m13-6v11c0 1.1-.9 2-2 2H4v-2h17V7z" },
			"child": []
		}]
	})(props);
}
function MdMoreVert(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2m0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdMenu(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z" },
			"child": []
		}]
	})(props);
}
function MdExpandMore(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z" },
			"child": []
		}]
	})(props);
}
function MdExpandLess(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m12 8-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z" },
			"child": []
		}]
	})(props);
}
function MdClose(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" },
			"child": []
		}]
	})(props);
}
function MdChevronRight(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" },
			"child": []
		}]
	})(props);
}
function MdCheck(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" },
			"child": []
		}]
	})(props);
}
function MdCancel(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2m5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12z" },
			"child": []
		}]
	})(props);
}
function MdCampaign(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M18 11v2h4v-2zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61M20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4M4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34" },
			"child": []
		}]
	})(props);
}
function MdArrowForward(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m12 4-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" },
			"child": []
		}]
	})(props);
}
function MdArrowBack(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z" },
			"child": []
		}]
	})(props);
}
function MdPlace(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5" },
			"child": []
		}]
	})(props);
}
function MdLocalShipping(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m13.5-9 1.96 2.5H17V9.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5" },
			"child": []
		}]
	})(props);
}
function MdLocalOffer(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m21.41 11.58-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58s1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41s-.23-1.06-.59-1.42M5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7" },
			"child": []
		}]
	})(props);
}
function MdLayers(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m11.99 18.54-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27z" },
			"child": []
		}]
	})(props);
}
function MdCategory(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "m12 2-5.5 9h11z" },
				"child": []
			},
			{
				"tag": "circle",
				"attr": {
					"cx": "17.5",
					"cy": "17.5",
					"r": "4.5"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M3 13.5h8v8H3z" },
				"child": []
			}
		]
	})(props);
}
function MdBadge(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 7h-5V4c0-1.1-.9-2-2-2h-2c-1.1 0-2 .9-2 2v3H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2M9 12c.83 0 1.5.67 1.5 1.5S9.83 15 9 15s-1.5-.67-1.5-1.5S8.17 12 9 12m3 6H6v-.75c0-1 2-1.5 3-1.5s3 .5 3 1.5zm1-9h-2V4h2zm5 7.5h-4V15h4zm0-3h-4V12h4z" },
			"child": []
		}]
	})(props);
}
function MdTune(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 17v2h6v-2zM3 5v2h10V5zm10 16v-2h8v-2h-8v-2h-2v6zM7 9v2H3v2h4v2h2V9zm14 4v-2H11v2zm-6-4h2V7h4V5h-4V3h-2z" },
			"child": []
		}]
	})(props);
}
function MdRemoveRedEye(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5M12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5m0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3" },
			"child": []
		}]
	})(props);
}
function MdReceiptLong(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M19.5 3.5 18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2v14H3v3c0 1.66 1.34 3 3 3h12c1.66 0 3-1.34 3-3V2zM19 19c0 .55-.45 1-1 1s-1-.45-1-1v-3H8V5h11z" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M9 7h6v2H9zM16 7h2v2h-2zM9 10h6v2H9zM16 10h2v2h-2z" },
				"child": []
			}
		]
	})(props);
}
function MdPhotoLibrary(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2m-11-4 2.03 2.71L16 11l4 5H8zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6z" },
			"child": []
		}]
	})(props);
}
function MdPhotoCamera(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "circle",
				"attr": {
					"cx": "12",
					"cy": "12",
					"r": "3.2"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5" },
				"child": []
			}
		]
	})(props);
}
function MdPalette(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10a2.5 2.5 0 0 0 2.5-2.5c0-.61-.23-1.2-.64-1.67a.53.53 0 0 1-.13-.33c0-.28.22-.5.5-.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9m5.5 11c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m-3-4c-.83 0-1.5-.67-1.5-1.5S13.67 6 14.5 6s1.5.67 1.5 1.5S15.33 9 14.5 9M5 11.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5S7.33 13 6.5 13 5 12.33 5 11.5m6-4c0 .83-.67 1.5-1.5 1.5S8 8.33 8 7.5 8.67 6 9.5 6s1.5.67 1.5 1.5" },
			"child": []
		}]
	})(props);
}
function MdImage(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2M8.5 13.5l2.5 3.01L14.5 12l4.5 6H5z" },
			"child": []
		}]
	})(props);
}
function MdEdit(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z" },
			"child": []
		}]
	})(props);
}
function MdCollections(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2m-11-4 2.03 2.71L16 11l4 5H8zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6z" },
			"child": []
		}]
	})(props);
}
function MdAutoAwesomeMotion(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M14 2H4a2 2 0 0 0-2 2v10h2V4h10zm4 4H8a2 2 0 0 0-2 2v10h2V8h10zm2 4h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8c1.1 0 2-.9 2-2v-8c0-1.1-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdAutoAwesome(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25z" },
			"child": []
		}]
	})(props);
}
function MdUpload(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M5 20h14v-2H5zm0-10h4v6h6v-6h4l-7-7z" },
			"child": []
		}]
	})(props);
}
function MdGridView(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "g",
			"attr": { "fillRule": "evenodd" },
			"child": [{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			}, {
				"tag": "path",
				"attr": { "d": "M3 3v8h8V3zm6 6H5V5h4zm-6 4v8h8v-8zm6 6H5v-4h4zm4-16v8h8V3zm6 6h-4V5h4zm-6 4v8h8v-8zm6 6h-4v-4h4z" },
				"child": []
			}]
		}]
	})(props);
}
function MdFolderZip(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2m-2 6h-2v2h2v2h-2v2h-2v-2h2v-2h-2v-2h2v-2h-2V8h2v2h2z" },
			"child": []
		}]
	})(props);
}
function MdFolderOpen(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2m0 12H4V8h16z" },
			"child": []
		}]
	})(props);
}
function MdFolder(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8z" },
			"child": []
		}]
	})(props);
}
function MdCloudUpload(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96M14 13v4h-4v-4H7l5-5 5 5z" },
			"child": []
		}]
	})(props);
}
function MdCloudOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19.35 10.04A7.49 7.49 0 0 0 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46a5.497 5.497 0 0 1 8.05 4.87v.5H19c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.56 2.62l1.45 1.45C23.16 18.16 24 16.68 24 15c0-2.64-2.05-4.78-4.65-4.96M3 5.27l2.75 2.74C2.56 8.15 0 10.77 0 14c0 3.31 2.69 6 6 6h11.73l2 2L21 20.73 4.27 4zM7.73 10l8 8H6c-2.21 0-4-1.79-4-4s1.79-4 4-4z" },
			"child": []
		}]
	})(props);
}
function MdCloudDone(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96M10 17l-3.5-3.5 1.41-1.41L10 14.17 15.18 9l1.41 1.41z" },
			"child": []
		}]
	})(props);
}
function MdStart(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M14.59 7.41 18.17 11H6v2h12.17l-3.59 3.59L16 18l6-6-6-6zM2 6v12h2V6z" },
			"child": []
		}]
	})(props);
}
function MdSecurity(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11z" },
			"child": []
		}]
	})(props);
}
function MdKeyboardDoubleArrowRight(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M6.41 6 5 7.41 9.58 12 5 16.59 6.41 18l6-6z" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "m13 6-1.41 1.41L16.17 12l-4.58 4.59L13 18l6-6z" },
				"child": []
			}
		]
	})(props);
}
function MdKeyboardDoubleArrowLeft(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M17.59 18 19 16.59 14.42 12 19 7.41 17.59 6l-6 6z" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "m11 18 1.41-1.41L7.83 12l4.58-4.59L11 6l-6 6z" },
				"child": []
			}
		]
	})(props);
}
function MdKeyboardArrowDown(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" },
			"child": []
		}]
	})(props);
}
function MdTableChart(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M10 10.02h5V21h-5zM17 21h3c1.1 0 2-.9 2-2v-9h-5zm3-18H5c-1.1 0-2 .9-2 2v3h19V5c0-1.1-.9-2-2-2M3 19c0 1.1.9 2 2 2h3V10H3z" },
			"child": []
		}]
	})(props);
}
function MdModeEdit(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z" },
			"child": []
		}]
	})(props);
}
function MdFormatQuote(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z" },
			"child": []
		}]
	})(props);
}
function MdEditNote(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 10h11v2H3zm0-2h11V6H3zm0 8h7v-2H3zm15.01-3.13.71-.71a.996.996 0 0 1 1.41 0l.71.71c.39.39.39 1.02 0 1.41l-.71.71zm-.71.71-5.3 5.3V21h2.12l5.3-5.3z" },
			"child": []
		}]
	})(props);
}
function MdBarChart(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M4 9h4v11H4zM16 13h4v7h-4zM10 4h4v16h-4z" },
			"child": []
		}]
	})(props);
}
function MdAttachMoney(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4" },
			"child": []
		}]
	})(props);
}
function MdShield(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5z" },
			"child": []
		}]
	})(props);
}
function MdSend(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" },
			"child": []
		}]
	})(props);
}
function MdSave(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V7zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m3-10H5V5h10z" },
			"child": []
		}]
	})(props);
}
function MdMail(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 4-8 5-8-5V6l8 5 8-5z" },
			"child": []
		}]
	})(props);
}
function MdLinkOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M17 7h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1 0 1.43-.98 2.63-2.31 2.98l1.46 1.46C20.88 15.61 22 13.95 22 12c0-2.76-2.24-5-5-5m-1 4h-2.19l2 2H16zM2 4.27l3.11 3.11A4.99 4.99 0 0 0 2 12c0 2.76 2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1 0-1.59 1.21-2.9 2.76-3.07L8.73 11H8v2h2.73L13 15.27V17h1.73l4.01 4L20 19.74 3.27 3z" },
				"child": []
			},
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 24V0"
				},
				"child": []
			}
		]
	})(props);
}
function MdLink(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1M8 13h8v-2H8zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5" },
			"child": []
		}]
	})(props);
}
function MdInventory2(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2m-5 12H9v-2h6zm5-7H4V4h16z" },
			"child": []
		}]
	})(props);
}
function MdInventory(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2m-5 12H9v-2h6zm5-7H4V4l16-.02z" },
			"child": []
		}]
	})(props);
}
function MdInsights(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M21 8c-1.45 0-2.26 1.44-1.93 2.51l-3.55 3.56c-.3-.09-.74-.09-1.04 0l-2.55-2.55C12.27 10.45 11.46 9 10 9c-1.45 0-2.27 1.44-1.93 2.52l-4.56 4.55C2.44 15.74 1 16.55 1 18c0 1.1.9 2 2 2 1.45 0 2.26-1.44 1.93-2.51l4.55-4.56c.3.09.74.09 1.04 0l2.55 2.55C12.73 16.55 13.54 18 15 18c1.45 0 2.27-1.44 1.93-2.52l3.56-3.55c1.07.33 2.51-.48 2.51-1.93 0-1.1-.9-2-2-2" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "m15 9 .94-2.07L18 6l-2.06-.93L15 3l-.92 2.07L12 6l2.08.93zM3.5 11 4 9l2-.5L4 8l-.5-2L3 8l-2 .5L3 9z" },
				"child": []
			}
		]
	})(props);
}
function MdInbox(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 3H4.99c-1.11 0-1.98.89-1.98 2L3 19c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5a2 2 0 0 0-2-2m0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19z" },
			"child": []
		}]
	})(props);
}
function MdDeleteSweep(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M15 16h4v2h-4zm0-8h7v2h-7zm0 4h6v2h-6zM3 18c0 1.1.9 2 2 2h6c1.1 0 2-.9 2-2V8H3zM14 5h-3l-1-1H6L5 5H2v2h12z" },
			"child": []
		}]
	})(props);
}
function MdContentCopy(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2m0 16H8V7h11z" },
			"child": []
		}]
	})(props);
}
function MdBolt(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": { "d": "M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66s.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21" },
			"child": []
		}]
	})(props);
}
function MdBlock(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2M4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.9 7.9 0 0 1 4 12m8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.9 7.9 0 0 1 20 12c0 4.42-3.58 8-8 8" },
			"child": []
		}]
	})(props);
}
function MdAdd(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" },
			"child": []
		}]
	})(props);
}
function MdRssFeed(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "circle",
				"attr": {
					"cx": "6.18",
					"cy": "17.82",
					"r": "2.18"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M4 4.44v2.83c7.03 0 12.73 5.7 12.73 12.73h2.83c0-8.59-6.97-15.56-15.56-15.56m0 5.66v2.83c3.9 0 7.07 3.17 7.07 7.07h2.83c0-5.47-4.43-9.9-9.9-9.9" },
				"child": []
			}
		]
	})(props);
}
function MdPhone(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02z" },
			"child": []
		}]
	})(props);
}
function MdMarkEmailRead(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 19a6.995 6.995 0 0 1 10-6.32V6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h8.08c-.05-.33-.08-.66-.08-1M4 6l8 5 8-5v2l-8 5-8-5zm13.34 16-3.54-3.54 1.41-1.41 2.12 2.12 4.24-4.24L23 16.34z" },
			"child": []
		}]
	})(props);
}
function MdLocationOn(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5" },
			"child": []
		}]
	})(props);
}
function MdKeyOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16.91 14.09 17 14l2 2 4-4.04L21 10h-8.17zM3.98 6.81A6.01 6.01 0 0 0 1 12c0 3.31 2.69 6 6 6 2.21 0 4.15-1.2 5.18-2.99l7.59 7.59 1.41-1.41L2.81 2.81 1.39 4.22zm5.93 5.93A3.015 3.015 0 0 1 7 15c-1.65 0-3-1.35-3-3 0-1.4.97-2.58 2.26-2.91z" },
			"child": []
		}]
	})(props);
}
function MdKey(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M21 10h-8.35A5.99 5.99 0 0 0 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6a5.99 5.99 0 0 0 5.65-4H13l2 2 2-2 2 2 4-4.04zM7 15c-1.65 0-3-1.35-3-3s1.35-3 3-3 3 1.35 3 3-1.35 3-3 3" },
			"child": []
		}]
	})(props);
}
function MdHub(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M8.4 18.2c.38.5.6 1.12.6 1.8 0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3c.44 0 .85.09 1.23.26l1.41-1.77a4.5 4.5 0 0 1-1.09-3.69l-2.03-.68A2.997 2.997 0 0 1 0 9.5c0-1.66 1.34-3 3-3s3 1.34 3 3c0 .07 0 .14-.01.21l2.03.68a4.47 4.47 0 0 1 3.22-2.32V5.91A3.02 3.02 0 0 1 9 3c0-1.66 1.34-3 3-3s3 1.34 3 3c0 1.4-.96 2.57-2.25 2.91v2.16c1.4.23 2.58 1.11 3.22 2.32L18 9.71V9.5c0-1.66 1.34-3 3-3s3 1.34 3 3-1.34 3-3 3c-1.06 0-1.98-.55-2.52-1.37l-2.03.68a4.49 4.49 0 0 1-1.09 3.69l1.41 1.77Q17.34 17 18 17c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3c0-.68.22-1.3.6-1.8l-1.41-1.77c-1.35.75-3.01.76-4.37 0z" },
			"child": []
		}]
	})(props);
}
function MdHourglassTop(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m6 2 .01 6L10 12l-3.99 4.01L6 22h12v-6l-4-4 4-3.99V2zm10 14.5V20H8v-3.5l4-4z" },
			"child": []
		}]
	})(props);
}
function MdForwardToInbox(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h9v-2H4V8l8 5 8-5v5h2V6c0-1.1-.9-2-2-2m-8 7L4 6h16zm7 4 4 4-4 4v-3h-4v-2h4z" },
			"child": []
		}]
	})(props);
}
function MdForum(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1m-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1" },
			"child": []
		}]
	})(props);
}
function MdEmail(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 4-8 5-8-5V6l8 5 8-5z" },
			"child": []
		}]
	})(props);
}
function MdContacts(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0zm0 0h24v24H0zm0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 0H4v2h16zM4 24h16v-2H4zM20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m-8 2.75c1.24 0 2.25 1.01 2.25 2.25s-1.01 2.25-2.25 2.25S9.75 10.24 9.75 9 10.76 6.75 12 6.75M17 17H7v-1.5c0-1.67 3.33-2.5 5-2.5s5 .83 5 2.5z" },
			"child": []
		}]
	})(props);
}
function MdChatBubble(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdChat(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2M6 9h12v2H6zm8 5H6v-2h8zm4-6H6V6h12z" },
			"child": []
		}]
	})(props);
}
function MdAlternateEmail(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10h5v-2h-5c-4.34 0-8-3.66-8-8s3.66-8 8-8 8 3.66 8 8v1.43c0 .79-.71 1.57-1.5 1.57s-1.5-.78-1.5-1.57V12c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5c1.38 0 2.64-.56 3.54-1.47.65.89 1.77 1.47 2.96 1.47 1.97 0 3.5-1.6 3.5-3.57V12c0-5.52-4.48-10-10-10m0 13c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3" },
			"child": []
		}]
	})(props);
}
function MdWifiTethering(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 11c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m6 2c0-3.31-2.69-6-6-6s-6 2.69-6 6c0 2.22 1.21 4.15 3 5.19l1-1.74c-1.19-.7-2-1.97-2-3.45 0-2.21 1.79-4 4-4s4 1.79 4 4c0 1.48-.81 2.75-2 3.45l1 1.74c1.79-1.04 3-2.97 3-5.19M12 3C6.48 3 2 7.48 2 13c0 3.7 2.01 6.92 4.99 8.65l1-1.73C5.61 18.53 4 15.96 4 13c0-4.42 3.58-8 8-8s8 3.58 8 8c0 2.96-1.61 5.53-4 6.92l1 1.73c2.99-1.73 5-4.95 5-8.65 0-5.52-4.48-10-10-10" },
			"child": []
		}]
	})(props);
}
function MdStorage(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M2 20h20v-4H2zm2-3h2v2H4zM2 4v4h20V4zm4 3H4V5h2zm-4 7h20v-4H2zm2-3h2v2H4z" },
			"child": []
		}]
	})(props);
}
function MdSell(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m21.41 11.41-8.83-8.83c-.37-.37-.88-.58-1.41-.58H4c-1.1 0-2 .9-2 2v7.17c0 .53.21 1.04.59 1.41l8.83 8.83c.78.78 2.05.78 2.83 0l7.17-7.17c.78-.78.78-2.04-.01-2.83M6.5 8C5.67 8 5 7.33 5 6.5S5.67 5 6.5 5 8 5.67 8 6.5 7.33 8 6.5 8" },
			"child": []
		}]
	})(props);
}
function MdWarning(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z" },
			"child": []
		}]
	})(props);
}
function MdErrorOutline(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2M12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8" },
			"child": []
		}]
	})(props);
}
function MdError(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m1 15h-2v-2h2zm0-4h-2V7h2z" },
			"child": []
		}]
	})(props);
}
function MdVolumeUp(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77" },
			"child": []
		}]
	})(props);
}
function MdVolumeOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63m2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71M4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a9 9 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9zM12 4 9.91 6.09 12 8.18z" },
			"child": []
		}]
	})(props);
}
function MdVideocam(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11z" },
			"child": []
		}]
	})(props);
}
function MdSlowMotionVideo(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M13.05 9.79 10 7.5v9l3.05-2.29L16 12zm0 0L10 7.5v9l3.05-2.29L16 12zm0 0L10 7.5v9l3.05-2.29L16 12zM11 4.07V2.05c-2.01.2-3.84 1-5.32 2.21L7.1 5.69A7.94 7.94 0 0 1 11 4.07M5.69 7.1 4.26 5.68A9.95 9.95 0 0 0 2.05 11h2.02c.18-1.46.76-2.79 1.62-3.9M4.07 13H2.05c.2 2.01 1 3.84 2.21 5.32l1.43-1.43A7.87 7.87 0 0 1 4.07 13m1.61 6.74A10 10 0 0 0 11 21.95v-2.02a7.94 7.94 0 0 1-3.9-1.62zM22 12c0 5.16-3.92 9.42-8.95 9.95v-2.02C16.97 19.41 20 16.05 20 12s-3.03-7.41-6.95-7.93V2.05C18.08 2.58 22 6.84 22 12" },
			"child": []
		}]
	})(props);
}
function MdRepeat(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z" },
			"child": []
		}]
	})(props);
}
function MdQueue(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M4 6H2v14c0 1.1.9 2 2 2h14v-2H4zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2m-1 9h-4v4h-2v-4H9V9h4V5h2v4h4z" },
			"child": []
		}]
	})(props);
}
function MdPlayCircle(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2M9.5 16.5v-9l7 4.5z" },
			"child": []
		}]
	})(props);
}
function MdPlayArrow(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M8 5v14l11-7z" },
			"child": []
		}]
	})(props);
}
function MdPause(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6 19h4V5H6zm8-14v14h4V5z" },
			"child": []
		}]
	})(props);
}
function MdVisibilityOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0zm0 0h24v24H0zm0 0h24v24H0zm0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7M2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2m4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3z" },
			"child": []
		}]
	})(props);
}
function MdVisibility(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5M12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5m0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3" },
			"child": []
		}]
	})(props);
}
function MdViewList(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 14h4v-4H3zm0 5h4v-4H3zM3 9h4V5H3zm5 5h13v-4H8zm0 5h13v-4H8zM8 5v4h13V5z" },
			"child": []
		}]
	})(props);
}
function MdVerified(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z" },
			"child": []
		}]
	})(props);
}
function MdUpgrade(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16 18v2H8v-2zM11 7.99V16h2V7.99h3L12 4 8 7.99z" },
			"child": []
		}]
	})(props);
}
function MdTrendingUp(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m16 6 2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z" },
			"child": []
		}]
	})(props);
}
function MdTrackChanges(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m19.07 4.93-1.41 1.41A8.01 8.01 0 0 1 20 12c0 4.42-3.58 8-8 8s-8-3.58-8-8c0-4.08 3.05-7.44 7-7.93v2.02C8.16 6.57 6 9.03 6 12c0 3.31 2.69 6 6 6s6-2.69 6-6c0-1.66-.67-3.16-1.76-4.24l-1.41 1.41C15.55 9.9 16 10.9 16 12c0 2.21-1.79 4-4 4s-4-1.79-4-4c0-1.86 1.28-3.41 3-3.86v2.14c-.6.35-1 .98-1 1.72 0 1.1.9 2 2 2s2-.9 2-2c0-.74-.4-1.38-1-1.72V2h-1C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10c0-2.76-1.12-5.26-2.93-7.07" },
			"child": []
		}]
	})(props);
}
function MdThumbUp(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M1 21h4V9H1zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73z" },
			"child": []
		}]
	})(props);
}
function MdTaskAlt(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M22 5.18 10.59 16.6l-4.24-4.24 1.41-1.41 2.83 2.83 10-10zm-2.21 5.04c.13.57.21 1.17.21 1.78 0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8c1.58 0 3.04.46 4.28 1.25l1.44-1.44A9.9 9.9 0 0 0 12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10c0-1.19-.22-2.33-.6-3.39z" },
			"child": []
		}]
	})(props);
}
function MdSystemUpdateAlt(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 .5h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m12 16.5 4-4h-3v-9h-2v9H8zm9-13h-6v1.99h6v14.03H3V5.49h6V3.5H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2v-14c0-1.1-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdStore(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4v2h16zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6zm-9 4H6v-4h6z" },
			"child": []
		}]
	})(props);
}
function MdShoppingCart(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2M1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0 0 20 4H5.21l-.94-2zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2" },
			"child": []
		}]
	})(props);
}
function MdShoppingBag(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2m-8 4c0 .55-.45 1-1 1s-1-.45-1-1V8h2zm2-6c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2m4 6c0 .55-.45 1-1 1s-1-.45-1-1V8h2z" },
			"child": []
		}]
	})(props);
}
function MdSettings(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6" },
			"child": []
		}]
	})(props);
}
function MdSearch(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14" },
			"child": []
		}]
	})(props);
}
function MdSchedule(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2M12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z" },
				"child": []
			}
		]
	})(props);
}
function MdRule(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16.54 11 13 7.46l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41zM11 7H2v2h9zm10 6.41L19.59 12 17 14.59 14.41 12 13 13.41 15.59 16 13 18.59 14.41 20 17 17.41 19.59 20 21 18.59 18.41 16zM11 15H2v2h9z" },
			"child": []
		}]
	})(props);
}
function MdReceipt(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M18 17H6v-2h12zm0-4H6v-2h12zm0-4H6V7h12zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2z" },
			"child": []
		}]
	})(props);
}
function MdPercent(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M7.5 11C9.43 11 11 9.43 11 7.5S9.43 4 7.5 4 4 5.57 4 7.5 5.57 11 7.5 11m0-5C8.33 6 9 6.67 9 7.5S8.33 9 7.5 9 6 8.33 6 7.5 6.67 6 7.5 6M4.002 18.583 18.59 3.996l1.414 1.414L5.417 19.997zM16.5 13c-1.93 0-3.5 1.57-3.5 3.5s1.57 3.5 3.5 3.5 3.5-1.57 3.5-3.5-1.57-3.5-3.5-3.5m0 5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5" },
			"child": []
		}]
	})(props);
}
function MdPendingActions(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M17 12c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5m1.65 7.35L16.5 17.2V14h1v2.79l1.85 1.85zM18 3h-3.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H6c-1.1 0-2 .9-2 2v15c0 1.1.9 2 2 2h6.11a6.7 6.7 0 0 1-1.42-2H6V5h2v3h8V5h2v5.08c.71.1 1.38.31 2 .6V5c0-1.1-.9-2-2-2m-6 2c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1" },
			"child": []
		}]
	})(props);
}
function MdPayment(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2m0 14H4v-6h16zm0-10H4V6h16z" },
			"child": []
		}]
	})(props);
}
function MdOutgoingMail(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M18.5 11c.17 0 .34.01.5.03V6.87C19 5.84 18.16 5 17.13 5H3.87C2.84 5 2 5.84 2 6.87v10.26C2 18.16 2.84 19 3.87 19h9.73c-.38-.75-.6-1.6-.6-2.5 0-3.04 2.46-5.5 5.5-5.5m-8.1 2L4 9.19V7h.23l6.18 3.68L16.74 7H17v2.16z" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "m19 13-1.41 1.41L19.17 16H15v2h4.17l-1.58 1.59L19 21l4-4z" },
				"child": []
			}
		]
	})(props);
}
function MdOpenInNew(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3z" },
			"child": []
		}]
	})(props);
}
function MdNoteAdd(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8zm2 14h-3v3h-2v-3H8v-2h3v-3h2v3h3zm-3-7V3.5L18.5 9z" },
			"child": []
		}]
	})(props);
}
function MdNetworkPing(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 14.67 3.41 6.09 2 7.5l8.5 8.5H4v2h16v-2h-6.5l5.15-5.15A2.5 2.5 0 1 0 19.5 6 2.5 2.5 0 0 0 17 8.5c0 .35.07.67.2.97z" },
			"child": []
		}]
	})(props);
}
function MdLogout(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m17 7-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4z" },
			"child": []
		}]
	})(props);
}
function MdLogin(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11 7 9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8z" },
			"child": []
		}]
	})(props);
}
function MdLock(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2m-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2m3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1z" },
			"child": []
		}]
	})(props);
}
function MdInfo(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m1 15h-2v-6h2zm0-8h-2V7h2z" },
			"child": []
		}]
	})(props);
}
function MdHourglassEmpty(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2zm10 14.5V20H8v-3.5l4-4zm-4-5-4-4V4h8v3.5z" },
			"child": []
		}]
	})(props);
}
function MdHistoryToggleOff(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m15.1 19.37 1 1.74c-.96.44-2.01.73-3.1.84v-2.02c.74-.09 1.44-.28 2.1-.56M4.07 13H2.05c.11 1.1.4 2.14.84 3.1l1.74-1c-.28-.66-.47-1.36-.56-2.1M15.1 4.63l1-1.74c-.96-.44-2-.73-3.1-.84v2.02c.74.09 1.44.28 2.1.56M19.93 11h2.02c-.11-1.1-.4-2.14-.84-3.1l-1.74 1c.28.66.47 1.36.56 2.1M8.9 19.37l-1 1.74c.96.44 2.01.73 3.1.84v-2.02c-.74-.09-1.44-.28-2.1-.56M11 4.07V2.05c-1.1.11-2.14.4-3.1.84l1 1.74c.66-.28 1.36-.47 2.1-.56m7.36 3.1 1.74-1.01c-.63-.87-1.4-1.64-2.27-2.27l-1.01 1.74c.59.45 1.1.96 1.54 1.54M4.63 8.9l-1.74-1c-.44.96-.73 2-.84 3.1h2.02c.09-.74.28-1.44.56-2.1m15.3 4.1c-.09.74-.28 1.44-.56 2.1l1.74 1c.44-.96.73-2.01.84-3.1zm-3.1 5.36 1.01 1.74c.87-.63 1.64-1.4 2.27-2.27l-1.74-1.01c-.45.59-.96 1.1-1.54 1.54M7.17 5.64l-1-1.75c-.88.64-1.64 1.4-2.27 2.28l1.74 1.01a7.7 7.7 0 0 1 1.53-1.54M5.64 16.83l-1.74 1c.63.87 1.4 1.64 2.27 2.27l1.01-1.74a7.7 7.7 0 0 1-1.54-1.53M13 7h-2v5.41l4.29 4.29 1.41-1.41-3.7-3.7z" },
			"child": []
		}]
	})(props);
}
function MdHistory(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.95 8.95 0 0 0 13 21a9 9 0 0 0 0-18m-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8z" },
			"child": []
		}]
	})(props);
}
function MdHelpOutline(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11 18h2v-2h-2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8m0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4" },
			"child": []
		}]
	})(props);
}
function MdHelp(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m1 17h-2v-2h2zm2.07-7.75-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25" },
			"child": []
		}]
	})(props);
}
function MdExtension(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7s2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5a2.5 2.5 0 0 0 0-5" },
			"child": []
		}]
	})(props);
}
function MdDoneAll(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m18 7-1.41-1.41-6.34 6.34 1.41 1.41zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12zM.41 13.41 6 19l1.41-1.41L1.83 12z" },
			"child": []
		}]
	})(props);
}
function MdDescription(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z" },
			"child": []
		}]
	})(props);
}
function MdDeleteOutline(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6zM8 9h8v10H8zm7.5-5-1-1h-5l-1 1H5v2h14V4z" },
			"child": []
		}]
	})(props);
}
function MdDeleteForever(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6zm2.46-7.12 1.41-1.41L12 12.59l2.12-2.12 1.41 1.41L13.41 14l2.12 2.12-1.41 1.41L12 15.41l-2.12 2.12-1.41-1.41L10.59 14zM15.5 4l-1-1h-5l-1 1H5v2h14V4z" },
				"child": []
			}
		]
	})(props);
}
function MdDelete(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z" },
			"child": []
		}]
	})(props);
}
function MdDashboard(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z" },
			"child": []
		}]
	})(props);
}
function MdCreditCard(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2m0 14H4v-6h16zm0-10H4V6h16z" },
			"child": []
		}]
	})(props);
}
function MdCheckCircle(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8z" },
			"child": []
		}]
	})(props);
}
function MdCalendarMonth(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 16H5V10h14zM9 14H7v-2h2zm4 0h-2v-2h2zm4 0h-2v-2h2zm-8 4H7v-2h2zm4 0h-2v-2h2zm4 0h-2v-2h2z" },
			"child": []
		}]
	})(props);
}
function MdAutorenew(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8A5.9 5.9 0 0 1 6 12c0-3.31 2.69-6 6-6m6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26" },
			"child": []
		}]
	})(props);
}
function MdArticle(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m-5 14H7v-2h7zm3-4H7v-2h10zm0-4H7V7h10z" },
			"child": []
		}]
	})(props);
}
function MdAnalytics(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2M9 17H7v-5h2zm4 0h-2v-3h2zm0-5h-2v-2h2zm4 5h-2V7h2z" },
			"child": []
		}]
	})(props);
}
function MdAdsClick(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M11.71 17.99A5.993 5.993 0 0 1 6 12c0-3.31 2.69-6 6-6 3.22 0 5.84 2.53 5.99 5.71l-2.1-.63a3.999 3.999 0 1 0-4.81 4.81zM22 12c0 .3-.01.6-.04.9l-1.97-.59c.01-.1.01-.21.01-.31 0-4.42-3.58-8-8-8s-8 3.58-8 8 3.58 8 8 8c.1 0 .21 0 .31-.01l.59 1.97c-.3.03-.6.04-.9.04-5.52 0-10-4.48-10-10S6.48 2 12 2s10 4.48 10 10m-3.77 4.26L22 15l-10-3 3 10 1.26-3.77 4.27 4.27 1.98-1.98z" },
			"child": []
		}]
	})(props);
}
function MdAdminPanelSettings(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [
			{
				"tag": "path",
				"attr": {
					"fill": "none",
					"d": "M0 0h24v24H0z"
				},
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M17 11c.34 0 .67.04 1 .09V6.27L10.5 3 3 6.27v4.91c0 4.54 3.2 8.79 7.5 9.82.55-.13 1.08-.32 1.6-.55-.69-.98-1.1-2.17-1.1-3.45 0-3.31 2.69-6 6-6" },
				"child": []
			},
			{
				"tag": "path",
				"attr": { "d": "M17 13c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4m0 1.38c.62 0 1.12.51 1.12 1.12s-.51 1.12-1.12 1.12-1.12-.51-1.12-1.12.5-1.12 1.12-1.12m0 5.37c-.93 0-1.74-.46-2.24-1.17.05-.72 1.51-1.08 2.24-1.08s2.19.36 2.24 1.08c-.5.71-1.31 1.17-2.24 1.17" },
				"child": []
			}
		]
	})(props);
}
function MdAccountCircle(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 4c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6m0 14c-2.03 0-4.43-.82-6.14-2.88a9.95 9.95 0 0 1 12.28 0C16.43 19.18 14.03 20 12 20" },
			"child": []
		}]
	})(props);
}
function MdAccountBalance(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M4 10h3v7H4zM10.5 10h3v7h-3zM2 19h20v3H2zM17 10h3v7h-3zM12 1 2 6v2h20V6z" },
			"child": []
		}]
	})(props);
}
function MdOutlineWorkspacePremium(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M9.68 13.69 12 11.93l2.31 1.76-.88-2.85L15.75 9h-2.84L12 6.19 11.09 9H8.25l2.31 1.84zM20 10c0-4.42-3.58-8-8-8s-8 3.58-8 8c0 2.03.76 3.87 2 5.28V23l6-2 6 2v-7.72A7.96 7.96 0 0 0 20 10m-8-6c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6 2.69-6 6-6m0 15-4 1.02v-3.1c1.18.68 2.54 1.08 4 1.08s2.82-.4 4-1.08v3.1z" },
			"child": []
		}]
	})(props);
}
function MdOutlineLayers(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "m11.99 18.54-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27zm0-11.47L17.74 9 12 13.47 6.26 9z" },
			"child": []
		}]
	})(props);
}
function MdOutlineContentCopy(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2m0 16H8V7h11z" },
			"child": []
		}]
	})(props);
}
function MdOutlineAccountBalance(props) {
	return GenIcon({
		"tag": "svg",
		"attr": { "viewBox": "0 0 24 24" },
		"child": [{
			"tag": "path",
			"attr": {
				"fill": "none",
				"d": "M0 0h24v24H0z"
			},
			"child": []
		}, {
			"tag": "path",
			"attr": { "d": "M6.5 10h-2v7h2zm6 0h-2v7h2zm8.5 9H2v2h19zm-2.5-9h-2v7h2zm-7-6.74L16.71 6H6.29zm0-2.26L2 6v2h19V6z" },
			"child": []
		}]
	})(props);
}
// node_modules/react-icons/si/index.mjs
function SiX(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" },
			"child": []
		}]
	})(props);
}
function SiWhatsapp(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" },
			"child": []
		}]
	})(props);
}
function SiTiktok(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" },
			"child": []
		}]
	})(props);
}
function SiStripe(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z" },
			"child": []
		}]
	})(props);
}
function SiPinterest(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" },
			"child": []
		}]
	})(props);
}
function SiPaypal(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z" },
			"child": []
		}]
	})(props);
}
function SiMeta(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z" },
			"child": []
		}]
	})(props);
}
function SiMessenger(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M12 0C5.24 0 0 4.952 0 11.64c0 3.499 1.434 6.521 3.769 8.61a.96.96 0 0 1 .323.683l.065 2.135a.96.96 0 0 0 1.347.85l2.381-1.053a.96.96 0 0 1 .641-.046A13 13 0 0 0 12 23.28c6.76 0 12-4.952 12-11.64S18.76 0 12 0m6.806 7.44c.522-.03.971.567.63 1.094l-4.178 6.457a.707.707 0 0 1-.977.208l-3.87-2.504a.44.44 0 0 0-.49.007l-4.363 3.01c-.637.438-1.415-.317-.995-.966l4.179-6.457a.706.706 0 0 1 .977-.21l3.87 2.505c.15.097.344.094.491-.007l4.362-3.008a.7.7 0 0 1 .364-.13" },
			"child": []
		}]
	})(props);
}
function SiInstagram(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" },
			"child": []
		}]
	})(props);
}
function SiGoogleanalytics(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M22.84 2.9982v17.9987c.0086 1.6473-1.3197 2.9897-2.967 2.9984a2.9808 2.9808 0 01-.3677-.0208c-1.528-.226-2.6477-1.5558-2.6105-3.1V3.1204c-.0369-1.5458 1.0856-2.8762 2.6157-3.1 1.6361-.1915 3.1178.9796 3.3093 2.6158.014.1201.0208.241.0202.3619zM4.1326 18.0548c-1.6417 0-2.9726 1.331-2.9726 2.9726C1.16 22.6691 2.4909 24 4.1326 24s2.9726-1.3309 2.9726-2.9726-1.331-2.9726-2.9726-2.9726zm7.8728-9.0098c-.0171 0-.0342 0-.0513.0003-1.6495.0904-2.9293 1.474-2.891 3.1256v7.9846c0 2.167.9535 3.4825 2.3505 3.763 1.6118.3266 3.1832-.7152 3.5098-2.327.04-.1974.06-.3983.0593-.5998v-8.9585c.003-1.6474-1.33-2.9852-2.9773-2.9882z" },
			"child": []
		}]
	})(props);
}
function SiGoogle(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" },
			"child": []
		}]
	})(props);
}
function SiFacebook(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" },
			"child": []
		}]
	})(props);
}
function SiDhl(props) {
	return GenIcon({
		"tag": "svg",
		"attr": {
			"role": "img",
			"viewBox": "0 0 24 24"
		},
		"child": [{
			"tag": "path",
			"attr": { "d": "M4.22 10.303l-.767 1.043h4.18c.21 0 .208.078.105.218-.105.142-.28.39-.386.534-.054.073-.154.207.171.207h1.71l.505-.69c.314-.426.028-1.312-1.095-1.312H4.22zm7.204 0l-1.475 2.002h5.39l1.473-2.002H14.61l-.843 1.146h-.985l.846-1.146h-2.203zm6.105 0l-1.474 2.002h2.334l1.472-2.002H17.53zm-12.845 1.3l-1.54 2.094h3.754c1.24 0 1.932-.844 2.145-1.136h-2.56c-.326 0-.226-.133-.172-.207.107-.143.283-.388.388-.53.104-.14.107-.22-.105-.22h-1.91zM0 12.562v.242h3.398l.176-.242H0zm9.762 0l-.836 1.136h2.203l.836-1.136H9.762zm3.185 0l-.836 1.136h2.203l.836-1.136h-2.203zm2.918 0s-.159.22-.238.326c-.276.374-.033.81.87.81h3.538l.834-1.136h-5.004zm5.408 0l-.177.242H24v-.242h-2.727zM0 13.01v.24h3.068l.178-.24H0zm20.943 0l-.175.24H24v-.24h-3.057zM0 13.457v.24h2.74l.176-.24H0zm20.615 0l-.177.24H24v-.24h-3.385z" },
			"child": []
		}]
	})(props);
}
export { MdDeleteForever as $, MdShoppingCart as $n, MdMail as $t, MdBlock as A, MdPlace as An, ShieldCheck as Ar, MdHub as At, MdCheckBoxOutlineBlank as B, MdRepeat as Bn, MdKeyboardArrowDown as Bt, MdArticle as C, MdPersonAdd as Cn, MdVolumeUp as Cr, MdGroupAdd as Ct, MdAutorenew as D, MdPhone as Dn, X as Dr, MdHistoryToggleOff as Dt, MdAutoAwesomeMotion as E, MdPersonRemove as En, MdWorkspacePremium as Er, MdHistory as Et, MdCategory as F, MdRadioButtonUnchecked as Fn, Building2 as Fr, MdInsights as Ft, MdCloudOff as G, MdSearch as Gn, MdLinkOff as Gt, MdChevronRight as H, MdRule as Hn, MdKeyboardDoubleArrowRight as Ht, MdChat as I, MdReceipt as In, require_react as Ir, MdInventory as It, MdContacts as J, MdSend as Jn, MdLocalShipping as Jt, MdCloudUpload as K, MdSecurity as Kn, MdLiveTv as Kt, MdChatBubble as L, MdReceiptLong as Ln, MdInventory2 as Lt, MdCalendarMonth as M, MdPlayCircle as Mn, RefreshCw as Mr, MdInbox as Mt, MdCampaign as N, MdPublic as Nn, ExternalLink as Nr, MdIndeterminateCheckBox as Nt, MdBadge as O, MdPhotoCamera as On, Store as Or, MdHourglassEmpty as Ot, MdCancel as P, MdQueue as Pn, CirclePlus as Pr, MdInfo as Pt, MdDelete as Q, MdShoppingBag as Qn, MdLogout as Qt, MdCheck as R, MdRefresh as Rn, MdKey as Rt, MdArrowForward as S, MdPerson as Sn, MdVolumeOff as Sr, MdGroup as St, MdAutoAwesome as T, MdPersonOutline as Tn, MdWifiTethering as Tr, MdHelpOutline as Tt, MdClose as U, MdSave as Un, MdLayers as Ut, MdCheckCircle as V, MdRssFeed as Vn, MdKeyboardDoubleArrowLeft as Vt, MdCloudDone as W, MdSchedule as Wn, MdLink as Wt, MdCreditCard as X, MdShare as Xn, MdLock as Xt, MdContentCopy as Y, MdSettings as Yn, MdLocationOn as Yt, MdDashboard as Z, MdShield as Zn, MdLogin as Zt, MdAdminPanelSettings as _, MdPayment as _n, MdVerified as _r, MdFolderZip as _t, SiInstagram as a, MdNoteAdd as an, MdStorefront as ar, MdEditNote as at, MdAnalytics as b, MdPeople as bn, MdVisibility as br, MdForwardToInbox as bt, SiPaypal as c, MdNotificationsNone as cn, MdSystemUpdateAlt as cr, MdError as ct, SiTiktok as d, MdOutlineAccountBalance as dn, MdThumbUp as dr, MdEventNote as dt, MdMarkEmailRead as en, MdSlowMotionVideo as er, MdDeleteOutline as et, SiWhatsapp as f, MdOutlineContentCopy as fn, MdTrackChanges as fr, MdExpandLess as ft, MdAdd as g, MdPause as gn, MdUpload as gr, MdFolderOpen as gt, MdAccountCircle as h, MdPalette as hn, MdUpgrade as hr, MdFolder as ht, SiGoogleanalytics as i, MdNetworkPing as in, MdStore as ir, MdEdit as it, MdBolt as j, MdPlayArrow as jn, ShieldAlert as jr, MdImage as jt, MdBarChart as k, MdPhotoLibrary as kn, ShoppingBag as kr, MdHourglassTop as kt, SiPinterest as l, MdOpenInNew as ln, MdTableChart as lr, MdErrorOutline as lt, MdAccountBalance as m, MdOutlineWorkspacePremium as mn, MdTune as mr, MdExtension as mt, SiFacebook as n, MdModeEdit as nn, MdStart as nr, MdDescription as nt, SiMessenger as o, MdNotifications as on, MdSubdirectoryArrowRight as or, MdEmail as ot, SiX as p, MdOutlineLayers as pn, MdTrendingUp as pr, MdExpandMore as pt, MdCollections as q, MdSell as qn, MdLocalOffer as qt, SiGoogle as r, MdMoreVert as rn, MdStorage as rr, MdDoneAll as rt, SiMeta as s, MdNotificationsActive as sn, MdSync as sr, MdEmojiEmotions as st, SiDhl as t, MdMenu as tn, MdStar as tr, MdDeleteSweep as tt, SiStripe as u, MdOutgoingMail as un, MdTaskAlt as ur, MdEventAvailable as ut, MdAdsClick as v, MdPayments as vn, MdVideocam as vr, MdFormatQuote as vt, MdAttachMoney as w, MdPersonOff as wn, MdWarning as wr, MdHelp as wt, MdArrowBack as x, MdPercent as xn, MdVisibilityOff as xr, MdGridView as xt, MdAlternateEmail as y, MdPendingActions as yn, MdViewList as yr, MdForum as yt, MdCheckBox as z, MdRemoveRedEye as zn, MdKeyOff as zt };
