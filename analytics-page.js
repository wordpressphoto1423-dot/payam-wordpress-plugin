(function () {
	'use strict';

	if (typeof window.payamAnalytics === 'undefined' || typeof window.Chart === 'undefined') {
		return;
	}

	var FONT_FAMILY = "'Vazir','Vazirmatn',Tahoma,sans-serif";
	if (window.Chart.defaults && window.Chart.defaults.font) {
		window.Chart.defaults.font.family = FONT_FAMILY;
	}

	var data    = window.payamAnalytics.breakdowns || {};
	var palette = window.payamAnalytics.colors || ['#22c4a4', '#ff9f43', '#a855f7', '#3b82f6', '#ef4444', '#f59e0b'];

	function faNum(n) {
		var map = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
		return String(n).replace(/[0-9]/g, function (d) { return map[+d]; });
	}

	function buildLegend(container, labels, values, colors) {
		if (!container) return;
		var total = values.reduce(function (a, b) { return a + (+b || 0); }, 0);
		var html = '';
		labels.forEach(function (lbl, i) {
			var v = +values[i] || 0;
			var pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0';
			html += '<div class="legend-row">'
				+ '<span class="legend-name"><span class="legend-dot" style="background:' + colors[i % colors.length] + '"></span>' + escapeHtml(lbl) + '</span>'
				+ '<span class="legend-pct">٪' + faNum(pct) + '</span>'
				+ '</div>';
		});
		container.innerHTML = html;
	}

	function escapeHtml(s) {
		return String(s).replace(/[&<>"']/g, function (c) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
		});
	}

	var canvases = document.querySelectorAll('[data-payam-chart]');
	canvases.forEach(function (canvas) {
		var group = canvas.getAttribute('data-payam-chart');
		var d = data[group];
		if (!d || !d.labels || !d.labels.length) {
			canvas.style.display = 'none';
			return;
		}

		var colors = d.labels.map(function (_, i) { return palette[i % palette.length]; });

		new window.Chart(canvas.getContext('2d'), {
			type: 'pie',
			data: {
				labels: d.labels,
				datasets: [{
					data: d.values,
					backgroundColor: colors,
					borderColor: '#fff',
					borderWidth: 2
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: true,
				plugins: {
					legend: { display: false },
					tooltip: {
						backgroundColor: '#ffffff',
						titleColor: '#1f2937',
						bodyColor: '#1f2937',
						borderColor: '#ececec',
						borderWidth: 1,
						padding: 10,
						cornerRadius: 8,
						displayColors: true,
						boxPadding: 4,
						rtl: true,
						textDirection: 'rtl',
						titleFont: { family: FONT_FAMILY, size: 12, weight: '700' },
						bodyFont:  { family: FONT_FAMILY, size: 12 },
						callbacks: {
							label: function (ctx) {
								var total = ctx.dataset.data.reduce(function (a, b) { return a + b; }, 0);
								var pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : '0';
								return ctx.label + ': ' + faNum(ctx.parsed) + ' (٪' + faNum(pct) + ')';
							}
						}
					}
				}
			}
		});

		// External legend (matches mockup style)
		var legendEl = canvas.parentElement.querySelector('.payam-an-chart-legend');
		buildLegend(legendEl, d.labels, d.values, colors);
	});
})();
