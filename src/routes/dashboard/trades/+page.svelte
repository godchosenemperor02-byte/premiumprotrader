<script>
	import { onMount } from "svelte";
	import { invalidateAll } from "$app/navigation";
	import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/ui/card";
	let { data } = $props();
	let supabase = $derived(data?.supabase);

	/** @typedef {{ id: string | number, symbol?: string, side?: string, margin_amount?: number | string, notional_amount?: number | string, leverage?: number | string, duration?: string, created_at?: string }} TradeHistoryRow */
	// Reactive State (Svelte 5 Runes)
	let amount = $state('');
	let stopLoss = $state('');
	let takeProfit = $state('');
	let leverage = $state('1x');
	let duration = $state('1h');
	let showAlert = $state(false);
	let alertMessage = $state('');
	let isSuccess = $state(true);
	let isFullscreen = $state(false);
	let isLoading = $state(false);
	/** @type {TradeHistoryRow[]} */
	let trades = $state([]);
	let isLoadingHistory = $state(true);
	let historyError = $state('');

	/** @type {HTMLDivElement | undefined} */
	let chartCardRef;
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let timer;

	let userId = $derived(data?.session?.user?.id || data?.profile?.id);
	const leverageOptions = ['1x', '2x', '5x', '10x', '25x', '50x', '100x'];
	const durationOptions = ['5m', '15m', '30m', '1h', '4h', '1d', '1w'];
	const marketGroups = {
		forex: {
			label: 'Forex',
			symbols: [
				{ symbol: 'FX:EURUSD', label: 'EUR/USD', description: 'Euro / U.S. Dollar' },
				{ symbol: 'FX:GBPUSD', label: 'GBP/USD', description: 'British Pound / U.S. Dollar' },
				{ symbol: 'FX:USDJPY', label: 'USD/JPY', description: 'U.S. Dollar / Japanese Yen' },
				{ symbol: 'FX:USDCHF', label: 'USD/CHF', description: 'U.S. Dollar / Swiss Franc' },
				{ symbol: 'FX:AUDUSD', label: 'AUD/USD', description: 'Australian Dollar / U.S. Dollar' },
				{ symbol: 'FX:USDCAD', label: 'USD/CAD', description: 'U.S. Dollar / Canadian Dollar' },
				{ symbol: 'FX:NZDUSD', label: 'NZD/USD', description: 'New Zealand Dollar / U.S. Dollar' },
				{ symbol: 'FX:EURGBP', label: 'EUR/GBP', description: 'Euro / British Pound' },
				{ symbol: 'FX:EURJPY', label: 'EUR/JPY', description: 'Euro / Japanese Yen' },
				{ symbol: 'FX:GBPJPY', label: 'GBP/JPY', description: 'British Pound / Japanese Yen' }
			]
		},
		stocks: {
			label: 'Stocks',
			symbols: [
				{ symbol: 'NASDAQ:AAPL', label: 'AAPL', description: 'Apple Inc.' },
				{ symbol: 'NASDAQ:MSFT', label: 'MSFT', description: 'Microsoft Corporation' },
				{ symbol: 'NASDAQ:NVDA', label: 'NVDA', description: 'NVIDIA Corporation' },
				{ symbol: 'NASDAQ:AMZN', label: 'AMZN', description: 'Amazon.com, Inc.' },
				{ symbol: 'NASDAQ:GOOGL', label: 'GOOGL', description: 'Alphabet Inc.' },
				{ symbol: 'NASDAQ:META', label: 'META', description: 'Meta Platforms, Inc.' },
				{ symbol: 'NASDAQ:TSLA', label: 'TSLA', description: 'Tesla, Inc.' },
				{ symbol: 'NYSE:BRK.B', label: 'BRK.B', description: 'Berkshire Hathaway Inc.' },
				{ symbol: 'NASDAQ:AVGO', label: 'AVGO', description: 'Broadcom Inc.' },
				{ symbol: 'NYSE:LLY', label: 'LLY', description: 'Eli Lilly and Company' }
			]
		},
		crypto: {
			label: 'Crypto',
			symbols: [
				{ symbol: 'BINANCE:BTCUSDT', label: 'BTC/USDT', description: 'Bitcoin / Tether' },
				{ symbol: 'BINANCE:ETHUSDT', label: 'ETH/USDT', description: 'Ethereum / Tether' },
				{ symbol: 'BINANCE:BNBUSDT', label: 'BNB/USDT', description: 'BNB / Tether' },
				{ symbol: 'BINANCE:SOLUSDT', label: 'SOL/USDT', description: 'Solana / Tether' },
				{ symbol: 'BINANCE:XRPUSDT', label: 'XRP/USDT', description: 'XRP / Tether' },
				{ symbol: 'BINANCE:DOGEUSDT', label: 'DOGE/USDT', description: 'Dogecoin / Tether' },
				{ symbol: 'BINANCE:ADAUSDT', label: 'ADA/USDT', description: 'Cardano / Tether' },
				{ symbol: 'BINANCE:TRXUSDT', label: 'TRX/USDT', description: 'TRON / Tether' },
				{ symbol: 'BINANCE:LINKUSDT', label: 'LINK/USDT', description: 'Chainlink / Tether' },
				{ symbol: 'BINANCE:AVAXUSDT', label: 'AVAX/USDT', description: 'Avalanche / Tether' }
			]
		}
	};
	/** @typedef {'forex' | 'stocks' | 'crypto'} MarketCategory */
	/** @type {MarketCategory[]} */
	const marketCategories = ['forex', 'stocks', 'crypto'];
	/** @type {MarketCategory} */
	let selectedCategory = $state('forex');
	/** @type {Record<MarketCategory, string>} */
	let selectedSymbols = $state({
		forex: 'FX:EURUSD',
		stocks: 'NASDAQ:AAPL',
		crypto: 'BINANCE:BTCUSDT'
	});
	let activeMarket = $derived(
		marketGroups[selectedCategory].symbols.find((market) => market.symbol === selectedSymbols[selectedCategory]) ??
			marketGroups[selectedCategory].symbols[0]
	);

	$effect(() => {
		if (supabase && userId) {
			fetchTradeHistory();
		}
	});

	async function fetchTradeHistory() {
		if (!supabase || !userId) return;

		isLoadingHistory = true;
		historyError = '';

		try {
			const { data: rows, error } = await supabase
				.from('trades')
				.select('*')
				.eq('user_id', userId)
				.order('created_at', { ascending: false });

			if (error) throw error;
			trades = rows ?? [];
		} catch (error) {
			console.error('Error fetching trade history:', error);
			historyError = getErrorMessage(error, 'Unable to load trade history.');
		} finally {
			isLoadingHistory = false;
		}
	}

	/**
	 * @param {unknown} error
	 * @param {string} fallback
	 */
	function getErrorMessage(error, fallback) {
		if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
			return error.message;
		}
		return fallback;
	}

	const handleMax = () => {
		amount = data.profile?.capital ?? 0;
	};

	/** @param {'buy' | 'sell'} type */
	const trade = async (type) => {
		if (isLoading) return;

		const tradeAmount = parseFloat(amount);
		const userCapital = parseFloat(data.profile?.capital ?? 0);
		const parsedStopLoss = stopLoss ? Number(stopLoss) : null;
		const parsedTakeProfit = takeProfit ? Number(takeProfit) : null;

		if (!tradeAmount || tradeAmount <= 0) {
			alertMessage = "Please enter a valid trade amount.";
			isSuccess = false;
			showAlert = true;
			return;
		}

		if (
			(parsedStopLoss !== null && (!Number.isFinite(parsedStopLoss) || parsedStopLoss <= 0)) ||
			(parsedTakeProfit !== null && (!Number.isFinite(parsedTakeProfit) || parsedTakeProfit <= 0))
		) {
			alertMessage = "Stop loss and take profit must be positive price values.";
			isSuccess = false;
			showAlert = true;
			return;
		}

		if (tradeAmount > userCapital) {
			alertMessage = "Your available capital is too low for this order.";
			isSuccess = false;
			showAlert = true;
			return;
		}

		// Set loading state
		isLoading = true;

		try {
			// The database deducts capital and records the trade in one transaction
			const { error } = await supabase.rpc('place_demo_trade', {
				p_side: type,
				p_symbol: activeMarket.label,
				p_margin: tradeAmount,
				p_leverage: parseInt(leverage, 10),
				p_duration: duration,
				p_stop_loss: parsedStopLoss,
				p_take_profit: parsedTakeProfit
			});
			if (error) throw error;

			await invalidateAll();
			await fetchTradeHistory();
			alertMessage = 'Your trade has been placed successfully. Contact your account manager for further details';
			isSuccess = true;
			showAlert = true;

			amount = '';
			stopLoss = '';
			takeProfit = '';
		} catch (error) {
			alertMessage = `Trade failed: ${getErrorMessage(error, 'An unexpected error occurred.')}`;
			isSuccess = false;
			showAlert = true;
		} finally {
			isLoading = false;

			if (timer) clearTimeout(timer);
			timer = setTimeout(() => {
				showAlert = false;
			}, 5000);
		}
	};

	/** @param {string | null | undefined} value */
	const formatDate = (value) => {
		if (!value) return '—';
		const date = new Date(value);
		return Number.isNaN(date.getTime())
			? '—'
			: date.toLocaleString(undefined, {
					month: 'short',
					day: 'numeric',
					year: 'numeric',
					hour: '2-digit',
					minute: '2-digit'
				});
	};

	/** @param {number | string | null | undefined} value */
	const formatMoney = (value) =>
		`${data.profile?.currency || '$'}${Number(value ?? 0).toLocaleString(undefined, {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})}`;

	// Toggle Fullscreen Functionality
	async function toggleFullscreen() {
		if (!chartCardRef) return;

		try {
			if (!document.fullscreenElement) {
				if (chartCardRef.requestFullscreen) {
					await chartCardRef.requestFullscreen();
				}
			} else {
				if (document.exitFullscreen) {
					await document.exitFullscreen();
				}
			}
		} catch (err) {
			// Fallback toggling via state if Browser API blocks request
			isFullscreen = !isFullscreen;
		}
	}

	// Safe TradingView script injector
	function loadTradingViewScript(symbol = activeMarket.symbol) {
		const container = document.getElementById("tv-advanced-chart");
		if (!container) return;
		container.innerHTML = "";

		const script = document.createElement("script");
		script.type = "text/javascript";
		script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
		script.async = true;
		const isLightTheme = document.documentElement.dataset.appTheme === "light";
		script.innerHTML = JSON.stringify({
			autosize: true,
			symbol,
			interval: "1",
			timezone: "Etc/UTC",
			theme: isLightTheme ? "light" : "dark",
			style: "1",
			locale: "en",
			enable_publishing: false,
			hide_side_toolbar: false,
			allow_symbol_change: false,
			calendar: false,
			backgroundColor: isLightTheme ? "rgba(255, 255, 255, 1)" : "rgba(15, 23, 42, 0.6)",
			gridColor: isLightTheme ? "rgba(226, 232, 240, 0.8)" : "rgba(30, 41, 59, 0.5)",
			hide_top_toolbar: false,
			save_image: false,
			support_host: "https://www.tradingview.com"
		});
		container.appendChild(script);
	}

	/** @param {'forex' | 'stocks' | 'crypto'} category */
	function selectMarket(category) {
		selectedCategory = category;
		loadTradingViewScript(activeMarket.symbol);
	}

	onMount(() => {
		loadTradingViewScript();
		const themeObserver = new MutationObserver(() => loadTradingViewScript());
		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-app-theme"]
		});

		const handleFullscreenChange = () => {
			isFullscreen = !!document.fullscreenElement;
		};

		document.addEventListener("fullscreenchange", handleFullscreenChange);

		return () => {
			if (timer) clearTimeout(timer);
			themeObserver.disconnect();
			document.removeEventListener("fullscreenchange", handleFullscreenChange);
		};
	});
</script>
<div class="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-8 text-slate-100">
	<!-- Top Bar / Header -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800/60 pb-6">
		<div class="space-y-1">
			<h1 class="text-3xl font-extrabold tracking-tight text-white font-serif">Live Trading</h1>
			<p class="text-slate-400 text-sm">
				Market chart and leveraged order tools.
			</p>
		</div>

		<Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md shadow-sm min-w-[240px]">
			<CardHeader class="pb-2">
				<CardTitle class="text-xs font-bold uppercase tracking-wider text-slate-400">
					Available Capital
				</CardTitle>
			</CardHeader>
			<CardContent>
				<div class="text-2xl font-bold text-slate-100 font-mono tracking-tight">
					{data.profile?.currency || '$'} {Number(data.profile?.capital ?? 0).toLocaleString()}
				</div>
				<p class="text-[11px] mt-1 text-slate-500 font-medium">Synced with current session</p>
			</CardContent>
		</Card>
	</div>

	<!-- TradingView Chart Widget with Fullscreen Toggle -->
	<div bind:this={chartCardRef} class="relative group">
		<Card class={`bg-slate-900/60 border-slate-800/80 backdrop-blur-md overflow-hidden shadow-sm transition-all duration-300 ${
			isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen w-screen bg-slate-950' : 'min-h-[520px]'
		}`}>
			<!-- Top Control Bar Overlay -->
			<div class="absolute top-3 right-3 z-20 flex items-center gap-2">
				<button
					type="button"
					onclick={toggleFullscreen}
					aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
					class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 backdrop-blur-md shadow-lg hover:text-white transition-all active:scale-95 cursor-pointer"
				>
					{#if isFullscreen}
						<!-- Compress / Exit Icon -->
						<svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 9L4 4m0 0l5 0m-5 0l0 5m11 0l5-5m0 0l-5 0m5 0l0 5M9 15l-5 5m0 0l5 0m-5 0l0-5m11 0l5 5m0 0l-5 0m5 0l0-5" />
						</svg>
						<span>Exit Fullscreen</span>
					{:else}
						<!-- Expand Icon -->
						<svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
						</svg>
						<span>Fullscreen</span>
					{/if}
				</button>
			</div>

			<!-- Chart Container -->
			<div 
				id="tv-advanced-chart" 
				class={`w-full transition-all duration-300 ${isFullscreen ? 'h-screen' : 'h-[520px]'}`}
			></div>
		</Card>
	</div>

	<!-- Order Execution Section -->
	<Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md shadow-md overflow-hidden">
		<CardHeader class="border-b border-slate-800/60 py-4">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
				<div>
					<CardTitle class="text-lg font-bold text-slate-100 tracking-tight">Quick Trade</CardTitle>
					<p class="text-xs text-slate-400 mt-0.5">Configure a {activeMarket.label} order with custom risk parameters</p>
				</div>
				<div class="flex items-center gap-2 self-start sm:self-auto px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
					<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
					<span class="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Trade Mode</span>
				</div>
			</div>
		</CardHeader>

		<CardContent class="p-6 space-y-6">
			<!-- Market Selectors -->
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
				{#each marketCategories as category}
					{@const group = marketGroups[category]}
					<div class="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3 transition-colors hover:border-slate-700">
						<label for={`market-${category}`} class="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
							{group.label}
						</label>
						<select
							id={`market-${category}`}
							aria-label={`Select ${group.label} market`}
							bind:value={selectedSymbols[category]}
							onchange={() => selectMarket(category)}
							onfocus={() => selectedCategory !== category && selectMarket(category)}
							class="w-full cursor-pointer appearance-none rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-blue-500/50 focus:border-blue-500/80 focus:outline-none"
						>
							{#each group.symbols as market}
								<option value={market.symbol} class="bg-slate-900 text-slate-200">
									{market.label} · {market.description}
								</option>
							{/each}
						</select>
					</div>
				{/each}
			</div>

			<!-- Selected Market -->
			<div class="flex items-center justify-between bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
				<div class="flex items-center gap-3.5">
					<div class="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-full flex items-center justify-center text-blue-400 font-bold font-mono">
						{activeMarket.label.slice(0, 1)}
					</div>
					<div>
						<p class="text-sm font-bold text-white font-mono leading-none">{activeMarket.label}</p>
						<p class="text-xs text-slate-400 mt-1">{activeMarket.description} · {marketGroups[selectedCategory].label}</p>
					</div>
				</div>
				<div class="text-right">
					<span class="text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-lg">
						{marketGroups[selectedCategory].label}
					</span>
				</div>
			</div>

			<!-- Amount Input -->
			<div class="space-y-2">
				<div class="flex justify-between items-center">
					<label for="amount" class="text-xs font-bold uppercase tracking-wider text-slate-400">
						Trade Amount ({data.profile?.currency || '$'})
					</label>
					<button 
						type="button" 
						onclick={handleMax} 
						class="text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors uppercase tracking-wider"
					>
						Max: {data.profile?.currency || '$'}{Number(data.profile?.capital ?? 0).toLocaleString()}
					</button>
				</div>
				<div class="relative">
					<input
						id="amount"
						type="number"
						step="0.01"
						bind:value={amount}
						placeholder="0.00"
						class="w-full bg-slate-950/60 border border-slate-800 rounded-lg pl-4 pr-16 py-3 text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/50 transition-all"
					/>
					<button 
						type="button" 
						onclick={handleMax} 
						class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-400 hover:bg-blue-500/10 px-2 py-1 rounded transition-colors"
					>
						MAX
					</button>
				</div>
			</div>

			<!-- Controls Grid (Leverage & Duration) -->
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div class="space-y-2">
					<label for="leverage" class="text-xs font-bold uppercase tracking-wider text-slate-400">Leverage</label>
					<select
						id="leverage"
						bind:value={leverage}
						class="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-blue-500/80 transition-all cursor-pointer"
					>
						{#each leverageOptions as option}
							<option value={option} class="bg-slate-900 text-slate-200">{option}</option>
						{/each}
					</select>
				</div>

				<div class="space-y-2">
					<label for="duration" class="text-xs font-bold uppercase tracking-wider text-slate-400">Trade Duration</label>
					<select
						id="duration"
						bind:value={duration}
						class="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-blue-500/80 transition-all cursor-pointer"
					>
						{#each durationOptions as option}
							<option value={option} class="bg-slate-900 text-slate-200">{option}</option>
						{/each}
					</select>
				</div>
			</div>

			<!-- Risk Parameters Grid -->
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div class="space-y-2">
					<label for="stopLoss" class="text-xs font-bold uppercase tracking-wider text-slate-400">
						Stop Loss ({data.profile?.currency || '$'})
					</label>
					<input
						id="stopLoss"
						type="number"
						step="0.01"
						bind:value={stopLoss}
						placeholder="Price level"
						class="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-rose-500/80 transition-all"
					/>
				</div>

				<div class="space-y-2">
					<label for="takeProfit" class="text-xs font-bold uppercase tracking-wider text-slate-400">
						Take Profit ({data.profile?.currency || '$'})
					</label>
					<input
						id="takeProfit"
						type="number"
						step="0.01"
						bind:value={takeProfit}
						placeholder="Price level"
						class="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/80 transition-all"
					/>
				</div>
			</div>

			<!-- Buy/Sell Execution Buttons -->
			<div class="grid grid-cols-2 gap-4 pt-2">
				<button
					type="button"
					onclick={() => trade('buy')}
					disabled={isLoading}
					class="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-lg transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
				>
					<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
					</svg>
					<span>Buy / Long</span>
				</button>

				<button
					type="button"
					onclick={() => trade('sell')}
					disabled={isLoading}
					class="py-3 px-4 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-lg transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
				>
					<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
					</svg>
					<span>Sell / Short</span>
				</button>
			</div>

			<!-- Order Summary Display -->
			<div class="grid grid-cols-3 gap-3 p-4 bg-slate-950/40 border border-slate-800/80 rounded-xl">
				<div class="text-center">
					<p class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Leverage</p>
					<p class="text-sm font-bold text-amber-400 font-mono">{leverage}</p>
				</div>
				<div class="text-center border-x border-slate-800/80">
					<p class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Duration</p>
					<p class="text-sm font-bold text-indigo-400 font-mono">{duration}</p>
				</div>
				<div class="text-center">
					<p class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Position Size</p>
					<p class="text-sm font-bold text-blue-400 font-mono">
						{data.profile?.currency || '$'}{((parseFloat(amount) || 0) * parseInt(leverage)).toFixed(2)}
					</p>
				</div>
			</div>

			<!-- Helper Information Footnote -->
			<div class="p-3 bg-slate-950/40 border border-slate-800/60 rounded-lg">
				<p class="text-xs text-slate-400 leading-relaxed flex items-center gap-2">
					<span class="text-blue-400 font-bold shrink-0">⚡ Tip:</span>
					Stop loss and take profit levels are recorded with your trade order.
				</p>
			</div>
		</CardContent>
	</Card>

	<!-- Trade History -->
	<Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md shadow-sm overflow-hidden">
		<CardHeader class="border-b border-slate-800/60 py-5">
			<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<CardTitle class="text-lg font-bold text-slate-100 tracking-tight">Trade History</CardTitle>
					<p class="text-xs text-slate-400 mt-1">Your most recent submitted Trade orders</p>
				</div>
				<button
					type="button"
					onclick={fetchTradeHistory}
					disabled={isLoadingHistory}
					class="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/50 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
				>
					<svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M20 7v5h-5" />
						<path d="M4 17v-5h5" />
						<path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
					</svg>
					{isLoadingHistory ? 'Refreshing…' : 'Refresh'}
				</button>
			</div>
		</CardHeader>
		<CardContent class="p-0">
			{#if isLoadingHistory && trades.length === 0}
				<div class="px-6 py-12 text-center text-sm text-slate-400" role="status">Loading trade history…</div>
			{:else if historyError}
				<div class="px-6 py-10 text-center" role="alert">
					<p class="text-sm font-medium text-rose-300">{historyError}</p>
					<p class="mt-1 text-xs text-slate-500">Check the trades table permissions and try again.</p>
				</div>
			{:else if trades.length === 0}
				<div class="mx-5 my-6 rounded-xl border border-dashed border-slate-700/80 px-5 py-10 text-center">
					<div class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-800/80 text-slate-400">
						<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
							<path d="M3 3v18h18" />
							<path d="m19 9-5 5-4-4-3 3" />
						</svg>
					</div>
					<p class="text-sm font-semibold text-slate-200">No trades yet</p>
					<p class="mt-1 text-xs text-slate-500">Your submitted demo orders will appear here.</p>
				</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full min-w-[650px] text-left text-sm text-slate-300">
						<thead class="bg-slate-950/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
							<tr>
								<th scope="col" class="px-5 py-3.5">Market / Side</th>
								<th scope="col" class="px-5 py-3.5">Date</th>
								<th scope="col" class="px-5 py-3.5">Margin</th>
								<th scope="col" class="px-5 py-3.5">Position</th>
								<th scope="col" class="px-5 py-3.5">Leverage / Duration</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-800/60">
							{#each trades as tradeRecord (tradeRecord.id)}
								<tr class="transition-colors hover:bg-slate-800/30">
									<td class="px-5 py-4">
										<div class="flex items-center gap-3">
											<span class={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
												tradeRecord.side?.toLowerCase() === 'buy'
													? 'bg-emerald-500/10 text-emerald-400'
													: 'bg-rose-500/10 text-rose-400'
											}`}>
												{tradeRecord.side?.toLowerCase() === 'buy' ? '↗' : '↘'}
											</span>
											<div>
											<p class="font-semibold text-slate-100">{tradeRecord.symbol || '—'}</p>
												<p class={`mt-0.5 text-[10px] font-bold uppercase tracking-wider ${
													tradeRecord.side?.toLowerCase() === 'buy' ? 'text-emerald-400' : 'text-rose-400'
												}`}>{tradeRecord.side || '—'}</p>
											</div>
										</div>
									</td>
									<td class="whitespace-nowrap px-5 py-4 text-xs text-slate-400">{formatDate(tradeRecord.created_at)}</td>
									<td class="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-slate-200">{formatMoney(tradeRecord.margin_amount)}</td>
									<td class="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-blue-300">{formatMoney(tradeRecord.notional_amount)}</td>
									<td class="whitespace-nowrap px-5 py-4 text-xs text-slate-300">
										<span class="font-mono font-semibold text-amber-300">{tradeRecord.leverage}x</span>
										<span class="mx-1.5 text-slate-700">/</span>
										{tradeRecord.duration || '—'}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="border-t border-slate-800/60 px-5 py-3 text-[11px] leading-relaxed text-slate-500">
					These are Trade orders recorded for your account; they are not sent to a live exchange.
				</p>
			{/if}
		</CardContent>
	</Card>

	<!-- Notification Toast Container -->
	{#if showAlert}
		<div class="fixed bottom-15 right-10 max-w-md z-50 transition-all duration-300">
			<div
				class={`rounded-xl border backdrop-blur-md shadow-xl p-4 flex items-start gap-3.5 ${
					isSuccess
						? 'bg-slate-900/95 border-emerald-500/40 text-emerald-200'
						: 'bg-slate-900/95 border-rose-500/40 text-rose-200'
				}`}
			>
				<div class="shrink-0 mt-0.5">
					{#if isSuccess}
						<div class="p-1 rounded-full bg-emerald-500/20 text-emerald-400">
							<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
							</svg>
						</div>
					{:else}
						<div class="p-1 rounded-full bg-rose-500/20 text-rose-400">
							<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</div>
					{/if}
				</div>

				<div class="flex-1 min-w-0">
					<h3 class="font-bold text-sm">
						{isSuccess ? 'Trade Executed' : 'Order Error'}
					</h3>
					<p class="text-xs text-slate-300 mt-1 leading-relaxed">
						{alertMessage}
					</p>
				</div>

				<button
					type="button"
					onclick={() => (showAlert = false)}
					class="shrink-0 text-slate-400 hover:text-white transition-colors p-1 cursor-pointer"
				>
					✕
				</button>
			</div>
		</div>
	{/if}
</div>
