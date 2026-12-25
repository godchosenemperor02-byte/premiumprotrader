<script>
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/ui/card";
  import { onMount } from "svelte";

  let { data } = $props();

  // Reactive stats state
  let stats = $state([
    
    { label: "Capital", value: data.profile?.capital ?? 0, change: "+91.9%", up: true },
{ label: "Profits", value: data.profile?.profit ?? 0, change: "+8.2%", up: true },
{ label: "Balance", value: data.profile?. balance ?? 0, change: "+18.2%", up: true }
  ]);

  // Market sentiment state (50-100)
  let marketSentiment = $state({ strength: 75, status: "Strong" });

  // Signal strength state
  let signalStrength = $state({ strength: data.profile?.signal ?? 0, status: "Weak" });

  const getSignalStatus = (strength) => {
    if (strength >= 75) return "Strong";
    if (strength >= 60) return "Good";
    if (strength >= 40) return "Fair";
    return "Weak";
  };

  const generateRandomChange = () => {
    const isPositive = Math.random() > 0.5;
    const value = (Math.random() * 20).toFixed(1);
    return { change: `${isPositive ? "+" : "-"}${value}%`, up: isPositive };
  };

  const generateMarketSentiment = () => {
    const strength = Math.floor(Math.random() * 51) + 50;
    let status = "Weak";
    if (strength >= 75) status = "Strong";
    else if (strength >= 60) status = "Good";
    return { strength, status };
  };

  function loadTradingViewScript(containerId, scriptConfig) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
    if (containerId === "tv-market-overview") {
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js";
    }
    script.async = true;
    script.innerHTML = JSON.stringify(scriptConfig);
    container.appendChild(script);
  }

  onMount(() => {
    const interval = setInterval(() => {
      stats = stats.map((stat) => ({ ...stat, ...generateRandomChange() }));
    }, 2000);

    const sentimentInterval = setInterval(() => {
      marketSentiment = generateMarketSentiment();
    }, 1500);

    const signalStatusInterval = setInterval(() => {
      signalStrength = {
        ...signalStrength,
        status: getSignalStatus(signalStrength.strength)
      };
    }, 1000);

    let widgetTheme = document.documentElement.dataset.appTheme ?? "dark";
    const symbolOverviewConfig = {
      symbols: [
        ["Apple", "NASDAQ:AAPL|1D"],
        ["Google", "NASDAQ:GOOGL|1D"],
        ["Microsoft", "NASDAQ:MSFT|1D"]
      ],
      chartOnly: false,
      width: "100%",
      height: "100%",
      locale: "en",
      colorTheme: widgetTheme,
      autosize: true,
      showVolume: false,
      showMA: false,
      hideDateRanges: false,
      hideMarketStatus: false,
      hideSymbolLogo: false,
      scalePosition: "right",
      scaleMode: "Normal",
      fontFamily: "Inter, sans-serif",
      fontSize: "10",
      noTimeScale: false,
      valuesTracking: "1",
      changeMode: "price-and-percent",
      chartType: "area",
      headerFontSize: "medium",
      lineWidth: 2,
      lineType: 0,
      dateRanges: ["1d|1", "1m|30", "3m|60", "12m|1D", "60m|1W", "all|1M"],
      upColor: "#10b981",
      downColor: "#ef4444",
      borderUpColor: "#10b981",
      borderDownColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
      isTransparent: true
    };

    const marketOverviewConfig = {
      colorTheme: widgetTheme,
      dateRange: "12M",
      showFloatingTooltip: false,
      isTransparent: true,
      locale: "en",
      largeChartUrl: "",
      plotLineColorGrowing: "rgba(59, 130, 246, 1)",
      plotLineColorFalling: "rgba(59, 130, 246, 1)",
      gridLineColor: "rgba(240, 243, 250, 0)",
      scaleFontColor: "rgba(156, 163, 175, 1)",
      belowLineFillColorGrowing: "rgba(59, 130, 246, 0.12)",
      belowLineFillColorFalling: "rgba(59, 130, 246, 0.12)",
      belowLineFillColorGrowingBottom: "rgba(59, 130, 246, 0)",
      belowLineFillColorFallingBottom: "rgba(59, 130, 246, 0)",
      symbolActiveColor: "rgba(59, 130, 246, 0.12)",
      tabs: [
        {
          title: "Indices",
          symbols: [
            { s: "FOREXCOM:SPXUSD", d: "S&P 500 Index" },
            { s: "FOREXCOM:NSXUSD", d: "US 100 Cash CFD" },
            { s: "FOREXCOM:DJI", d: "Dow Jones Industrial Average Index" },
            { s: "INDEX:NKY", d: "Japan 225" },
            { s: "INDEX:DEU40", d: "DAX Index" },
            { s: "FOREXCOM:UKXGBP", d: "FTSE 100 Index" }
          ]
        },
        {
          title: "Futures",
          symbols: [
            { s: "BMFBOVESPA:ISP1!", d: "S&P 500" },
            { s: "BMFBOVESPA:EUR1!", d: "Euro" },
            { s: "CMCMARKETS:GOLD", d: "Gold" },
            { s: "PYTH:WTI3!", d: "WTI Crude Oil" },
            { s: "BMFBOVESPA:CCM1!", d: "Corn" }
          ]
        },
        {
          title: "Forex",
          symbols: [
            { s: "FX:EURUSD", d: "EUR to USD" },
            { s: "FX:GBPUSD", d: "GBP to USD" },
            { s: "FX:USDJPY", d: "USD to JPY" },
            { s: "FX:USDCHF", d: "USD to CHF" },
            { s: "FX:AUDUSD", d: "AUD to USD" },
            { s: "FX:USDCAD", d: "USD to CAD" }
          ]
        }
      ],
      width: "100%",
      height: "100%",
      showSymbolLogo: true,
      showChart: true
    };

    loadTradingViewScript("tv-symbol-overview", symbolOverviewConfig);
    loadTradingViewScript("tv-market-overview", marketOverviewConfig);

    const themeObserver = new MutationObserver(() => {
      const nextTheme = document.documentElement.dataset.appTheme ?? "dark";
      if (nextTheme === widgetTheme) return;

      widgetTheme = nextTheme;
      symbolOverviewConfig.colorTheme = nextTheme;
      marketOverviewConfig.colorTheme = nextTheme;
      loadTradingViewScript("tv-symbol-overview", symbolOverviewConfig);
      loadTradingViewScript("tv-market-overview", marketOverviewConfig);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-app-theme"]
    });

    return () => {
      clearInterval(interval);
      clearInterval(sentimentInterval);
      clearInterval(signalStatusInterval);
      themeObserver.disconnect();
    };
  });

  const getGradientClass = (strength) => {
    if (strength >= 75) return "from-emerald-500 to-green-400";
    if (strength >= 60) return "from-amber-500 to-yellow-400";
    return "from-rose-500 to-red-400";
  };

  const getTextColorClass = (strength) => {
    if (strength >= 75) return "text-emerald-400";
    if (strength >= 60) return "text-amber-400";
    return "text-rose-400";
  };
</script>

<div class="max-w-[1600px] mx-auto p-3 sm:p-5 lg:p-8 space-y-5 sm:space-y-6 text-slate-100">
  <h1 class="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
    Welcome back{data.profile?.first_name ? `, ${data.profile.first_name}` : ''}
  </h1>

  <!-- KYC Verification Status -->
  <div
    class={`flex items-center justify-between gap-3 p-3 sm:p-4 rounded-xl border ${
      data.profile?.kyc
        ? 'bg-emerald-500/10 border-emerald-500/20'
        : 'bg-amber-500/10 border-amber-500/20'
    }`}
  >
    <div class="flex items-center gap-3">
      <div
        class={`flex items-center justify-center w-9 h-9 rounded-full ${
          data.profile?.kyc
            ? 'bg-emerald-500/20 text-emerald-400'
            : 'bg-amber-500/20 text-amber-400'
        }`}
      >
        {#if data.profile?.kyc}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        {:else}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
            <path d="M10.3 3.2 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.2a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        {/if}
      </div>

      <div>
        <p class={`text-sm font-bold ${data.profile?.kyc ? 'text-emerald-400' : 'text-amber-400'}`}>
          {data.profile?.kyc ? 'KYC Verified' : 'KYC Verification Required'}
        </p>
        <p class="text-xs text-slate-400 mt-0.5">
          {data.profile?.kyc
            ? 'Your identity has been successfully verified.'
            : 'Complete your KYC verification to unlock all account features.'}
        </p>
      </div>
    </div>

    {#if !data.profile?.kyc}
      <a href="/dashboard/kyc" class="shrink-0 px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors">
        Verify Now
      </a>
    {:else}
      <span class="shrink-0 px-3 py-1.5 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        Verified
      </span>
    {/if}
  </div>

 <!-- Unified Balances & Market Sentiment Card -->
<div class="relative w-full overflow-hidden rounded-2xl bg-transparent p-4 sm:p-6 shadow-lg">

  <!-- Top Balances Row -->
  <div class="relative z-10 grid grid-cols-3 items-start gap-2 sm:gap-4">
    {#each stats as stat, i}
      <div class={`min-w-0 ${i === 0 ? 'text-left' : i === 1 ? 'text-center' : 'text-right'}`}>
        <p class="text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider text-blue-200/80 truncate">
          {stat.label}
        </p>

        <p class="text-sm sm:text-xl font-bold text-white font-mono tracking-tight mt-1 whitespace-nowrap">
          {data.profile?.currency || '$'}{stat.value}
        </p>

        <p class={`text-[10px] sm:text-[11px] font-semibold mt-1 whitespace-nowrap ${stat.up ? 'text-emerald-300' : 'text-rose-300'}`}>
          {stat.change}
        </p>
      </div>
    {/each}
  </div>

  <!-- Subtle Decorative Wave Graphic -->
  <div class="relative z-0 my-4 sm:my-5 h-8 sm:h-12 w-full opacity-50 pointer-events-none">
    <svg viewBox="0 0 600 60" fill="none" preserveAspectRatio="none" class="w-full h-full">
      <path
        d="M0 40 C 120 40, 180 42, 260 22 C 340 5, 420 35, 600 18"
        stroke="rgba(147, 197, 253, 0.7)"
        stroke-width="2"
        stroke-linecap="round"
      />
      <path
        d="M0 45 C 150 45, 220 48, 300 32 C 380 18, 460 38, 600 28"
        stroke="rgba(191, 219, 254, 0.35)"
        stroke-width="1.5"
        stroke-linecap="round"
      />
    </svg>
  </div>

  <!-- Market Sentiment Bar -->
  <div class="relative z-10 space-y-2.5">
    <div class="w-full h-2 bg-white/15 rounded-full overflow-hidden">
      <div
        class={`h-full rounded-full bg-gradient-to-r ${getGradientClass(marketSentiment.strength)} transition-all duration-500 ease-out`}
        style="width: {marketSentiment.strength}%;"
      ></div>
    </div>

    <div class="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs font-semibold tracking-wider uppercase text-blue-100/90">
      <span>Market Sentiment ({marketSentiment.strength}%)</span>
      <span class={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/50 ${getTextColorClass(marketSentiment.strength)}`}>
        {marketSentiment.status}
      </span>
    </div>
  </div>

</div>

  <!-- Signal Strength & Subscription Cards -->
<div class="grid grid-cols-2 gap-3">

  <!-- Signal Strength Card -->
  <div class="min-w-0 p-3 sm:p-4 rounded-xl bg-slate-900/60 backdrop-blur-md shadow-sm">
    <div class="flex items-center gap-2 mb-2">
      <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-500/10">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 20h.01M7 20v-4m5 4v-8m5 8V8m5 12V4" />
        </svg>
      </div>
      <span class="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
        Signal
      </span>
    </div>

    <div class="flex items-baseline gap-1">
      <span class="text-2xl sm:text-3xl font-extrabold font-mono text-slate-100">
        {signalStrength.strength}
      </span>
      <span class="text-sm font-semibold text-slate-400">%</span>
    </div>

    <p class={`text-[10px] font-semibold mt-1 ${getTextColorClass(signalStrength.strength)}`}>
      {signalStrength.status}
    </p>
  </div>

  <!-- Subscription Plan Card -->
  <div class="min-w-0 p-3 sm:p-4 rounded-xl bg-slate-900/60 backdrop-blur-md shadow-sm">
    <div class="flex items-center gap-2 mb-2">
      <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-purple-500/10">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.5 0-3 .7-3 2s1.5 2 3 2 3 .7 3 2-1.5 2-3 2m0-10V6m0 12v-2m9-4a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      </div>
      <span class="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
        Subscription
      </span>
    </div>

    <p class="text-base sm:text-xl font-bold text-white truncate">
      {data.profile?.subscription || 'Basic'}
    </p>

    <p class="text-[10px] text-slate-500 mt-1">
      Active plan 
    </p>
  </div>

</div>

  <!-- Quick Actions (Full-width & Stacked Vertically on Mobile, Just Above Charts) -->
  <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
    <a
      href="/dashboard/deposit"
      class="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white text-black font-bold text-sm uppercase tracking-wide rounded-xl transition-all shadow-md active:scale-[0.98]"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
      </svg>
      Deposit
    </a>
    <a
      href="/dashboard/trades"
      class="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm uppercase tracking-wide rounded-xl transition-all shadow-md shadow-rose-950/30 active:scale-[0.98]"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M22 7 13.5 15.5 8.5 10.5 2 17" />
        <path d="M16 7h6v6" />
      </svg>
      Trade
    </a>
  </div>

  <!-- Main Trading Section Grid -->
  <div class="grid gap-8 lg:grid-cols-3">
    <!-- Charts Container -->
    <div class="lg:col-span-2 space-y-6">
      <!-- Symbol Overview Card -->
      <Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md overflow-hidden min-h-[480px]">
        <div id="tv-symbol-overview" class="w-full h-[480px]"></div>
      </Card>

      <!-- Active Positions & Market Overview -->
      <Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md overflow-hidden flex flex-col min-h-[550px]">
        <CardHeader class="border-b border-slate-800/60 py-4">
          <CardTitle class="text-xs font-bold uppercase tracking-wider text-slate-400">Active Positions & Market Overview</CardTitle>
        </CardHeader>
        <CardContent class="p-0 flex-1">
          <div id="tv-market-overview" class="w-full h-[500px]"></div>
        </CardContent>
      </Card>
    </div>

    <!-- Right Sidebar / Watchlist -->
    <div class="space-y-6">
      <Card class="bg-slate-900/60 border-slate-800/80 backdrop-blur-md">
        <CardHeader class="border-b border-slate-800/60 py-4">
          <CardTitle class="text-xs font-bold uppercase tracking-wider text-slate-400">Market Watch</CardTitle>
        </CardHeader>
        <CardContent class="p-0">
          <div class="divide-y divide-slate-800/60">
            {#each [
              { asset: "EUR/USD", price: "1.08420", change: "+0.04%" },
              { asset: "GBP/USD", price: "1.27540", change: "-0.12%" },
              { asset: "USD/JPY", price: "154.32", change: "+0.45%" },
              { asset: "XAU/USD", price: "2,312.40", change: "-0.22%" },
            ] as ticker}
              <div class="flex items-center justify-between px-5 py-3.5 hover:bg-slate-800/30 transition-colors cursor-pointer">
                <span class="text-sm font-bold text-slate-200 font-mono">{ticker.asset}</span>
                <div class="text-right">
                  <p class="text-sm font-bold text-slate-100 font-mono">{ticker.price}</p>
                  <p class={`text-[11px] font-semibold ${ticker.change.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {ticker.change}
                  </p>
                </div>
              </div>
            {/each}
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</div>
