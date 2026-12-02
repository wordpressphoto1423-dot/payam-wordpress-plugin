/**
 * Payam – Post/Product/Order Send Buttons
 *
 * Loaded on post edit screens (post.php, post-new.php) and post list tables
 * (edit.php). Uses the payam_ps localized object instead of the payam/payam_text
 * objects that are only available on plugin admin pages.
 */
(function ($) {
	'use strict';

	$(function () {
		initPostSendButtons();
		initProductSendButtons();
		initOrderSendButtons();
		initBulkSendModal();
		initRowSendButtons();
		initBulkPlatformButtons();
	});

	/* ── List-table row send buttons ─────────────────────────────────── */
	function initRowSendButtons() {
		var labels = {
			success: 'ارسال موفق',
			failed:  'ارسال ناموفق',
			pending: 'هنوز ارسال نشده',
			sending: 'در حال ارسال…'
		};

		function setPillState($pill, state) {
			$pill.removeClass('payam-status-success payam-status-failed payam-status-pending payam-status-sending')
				.addClass('payam-status-' + state)
				.text(labels[state] || labels.pending);
		}

		function sendChannels($btn, postId, postType, channelIds) {
			var $stack = $btn.closest('.payam-cell-stack');
			var $pills = $stack.find('.payam-cell-status').filter(function () {
				return channelIds.indexOf(String($(this).data('channel-id'))) !== -1
					|| channelIds.indexOf(parseInt($(this).data('channel-id'), 10)) !== -1;
			});

			$pills.each(function () { setPillState($(this), 'sending'); });
			$btn.prop('disabled', true);

			var action = postType === 'product' ? 'payam_send_product' : 'payam_send_post';
			var data = {
				action:      action,
				nonce:       payam_ps.nonce,
				channel_ids: channelIds
			};
			if (postType === 'product') {
				data.product_id = postId;
			} else {
				data.post_id   = postId;
				data.post_type = postType;
			}

			$.post(payam_ps.ajaxurl, data, function (res) {
				$btn.prop('disabled', false);
				var byCh = (res && res.data && res.data.results) ? res.data.results : null;
				$pills.each(function () {
					var id = parseInt($(this).data('channel-id'), 10);
					var state;
					if (byCh && Object.prototype.hasOwnProperty.call(byCh, id)) {
						state = byCh[id] ? 'success' : 'failed';
					} else {
						state = (res && res.success) ? 'success' : 'failed';
					}
					setPillState($(this), state);
				});
			}).fail(function () {
				$btn.prop('disabled', false);
				$pills.each(function () { setPillState($(this), 'failed'); });
			});
		}

		$(document).on('click', '.payam-row-send', function (e) {
			e.preventDefault();
			var $btn = $(this);
			sendChannels($btn,
				parseInt($btn.data('post-id'), 10),
				String($btn.data('post-type')),
				[parseInt($btn.data('channel-id'), 10)]
			);
		});

		$(document).on('click', '.payam-row-send-all', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var raw = String($btn.data('channel-ids') || '');
			var ids = raw.split(',').map(function (s) { return parseInt(s, 10); }).filter(Boolean);
			if (! ids.length) { return; }
			sendChannels($btn,
				parseInt($btn.data('post-id'), 10),
				String($btn.data('post-type')),
				ids
			);
		});
	}

	/* ── Top-bar per-platform bulk buttons ───────────────────────────── */
	function initBulkPlatformButtons() {
		$(document).on('click', '.payam-bulk-platform-btn', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var raw = String($btn.data('channel-ids') || '');
			var ids = raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
			if (! ids.length) { return; }

			var $checked = $('input[name="post[]"]:checked');
			if ($checked.length === 0) {
				alert('ابتدا نوشته‌هایی را انتخاب کنید.');
				return;
			}

			// Open the existing modal via the main bulk button's handler
			$('#payam-bulk-send-btn').trigger('click');

			// Reduce channel selection to this platform's channels only
			$('.payam-bulk-channel-check').prop('checked', false);
			$('.payam-bulk-platform-master').prop('checked', false);

			ids.forEach(function (id) {
				$('.payam-bulk-channel-check[value="' + id + '"]').prop('checked', true);
			});

			// Sync the platform master checkbox to "all selected" if every channel of that platform is now checked
			var platform = $btn.data('platform');
			var $all = $('.payam-bulk-channel-check[data-platform="' + platform + '"]');
			var allOn = $all.length > 0 && $all.length === $all.filter(':checked').length;
			$('.payam-bulk-platform-master[data-platform="' + platform + '"]').prop('checked', allOn);

			$('.payam-bulk-channel-check').first().trigger('change');
		});
	}

	/* ── Post send (meta box) ────────────────────────────────────────── */
	function initPostSendButtons() {
		function doSend($btn, postId, postType) {
			var $meta    = $btn.closest('.payam-post-meta');
			var $checked = $meta.find('.payam-meta-channel-check:checked');
			var $status  = $meta.find('.payam-send-status');

			if ($checked.length === 0) {
				$status.show().css('color', '#d63638').text('لطفاً حداقل یک کانال انتخاب کنید');
				return;
			}

			var channelIds  = $checked.map(function () { return $(this).val(); }).get();
			var originalText = $btn.text();
			$btn.prop('disabled', true).text(payam_ps.sending);
			$status.hide();

			$.post(payam_ps.ajaxurl, {
				action:      'payam_send_post',
				nonce:       payam_ps.nonce,
				post_id:     postId,
				post_type:   postType,
				channel_ids: channelIds,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					$status.show().css('color', '#00a32a').text(payam_ps.send_success);
				} else {
					$status.show().css('color', '#d63638').text(payam_ps.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				$status.show().css('color', '#d63638').text(payam_ps.error);
			});
		}

		$(document).on('click', '.payam-send-post', function () {
			var $btn = $(this);
			doSend($btn, $btn.data('post-id'), $btn.data('post-type'));
		});
	}

	/* ── Product send (meta box) ─────────────────────────────────────── */
	function initProductSendButtons() {
		function doSend($btn, productId) {
			var $meta    = $btn.closest('.payam-product-meta');
			var $checked = $meta.find('.payam-meta-channel-check:checked');
			var $status  = $meta.find('.payam-send-status');

			if ($checked.length === 0) {
				$status.show().css('color', '#d63638').text('لطفاً حداقل یک کانال انتخاب کنید');
				return;
			}

			var channelIds   = $checked.map(function () { return $(this).val(); }).get();
			var originalText = $btn.text();
			$btn.prop('disabled', true).text(payam_ps.sending);
			$status.hide();

			$.post(payam_ps.ajaxurl, {
				action:      'payam_send_product',
				nonce:       payam_ps.nonce,
				product_id:  productId,
				channel_ids: channelIds,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					$status.show().css('color', '#00a32a').text(payam_ps.send_success);
				} else {
					$status.show().css('color', '#d63638').text(payam_ps.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				$status.show().css('color', '#d63638').text(payam_ps.error);
			});
		}

		$(document).on('click', '.payam-send-product', function () {
			doSend($(this), $(this).data('product-id'));
		});
	}

	/* ── Order send (meta box) ───────────────────────────────────────── */
	function initOrderSendButtons() {
		$(document).on('click', '.payam-send-order', function () {
			var $btn        = $(this);
			var orderId     = $btn.data('order-id');
			var originalText = $btn.text();

			$btn.prop('disabled', true).text(payam_ps.sending);

			$.post(payam_ps.ajaxurl, {
				action:   'payam_send_order',
				nonce:    payam_ps.nonce,
				order_id: orderId,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					var $status = $btn.closest('.payam-product-meta').find('.payam-send-status');
					$status.show().css('color', '#00a32a').text(payam_ps.send_success);
				} else {
					alert(payam_ps.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				alert(payam_ps.error);
			});
		});
	}

	/* ── Bulk Send Modal ─────────────────────────────────────────────── */
	function initBulkSendModal() {
		if (! $('#payam-bulk-send-btn').length) {
			return;
		}

		function updatePreview() {
			var postCount    = parseInt($('#payam-bulk-selected-count').text()) || 0;
			var channelCount = $('.payam-bulk-channel-check:checked').length;
			var totalSends   = postCount * channelCount;
			var batchSize    = parseInt($('#payam-bulk-batch-size').val()) || 5;
			var delay        = parseInt($('#payam-bulk-delay').val()) || 60;
			var batches      = batchSize > 0 ? Math.ceil(totalSends / batchSize) : 0;
			var estSecs      = batches * delay;
			var estMin       = Math.round(estSecs / 60);

			$('#payam-bulk-channel-count').text(channelCount);
			$('#payam-bulk-total-sends').text(totalSends);
			$('#payam-bulk-estimated-time').text(estMin);
		}

		$('#payam-bulk-send-btn').on('click', function () {
			var $checked = $('input[name="post[]"]:checked');
			if ($checked.length === 0) {
				alert('ابتدا نوشته‌هایی را انتخاب کنید.');
				return;
			}

			var postIds = $checked.map(function () { return $(this).val(); }).get();
			$('#payam-bulk-send-modal').data('post-ids', postIds);
			$('#payam-bulk-selected-count').text(postIds.length);
			$('#payam-bulk-send-result').html('').hide();
			$('#payam-bulk-result-counters').hide();
			$('#payam-bulk-count-ok').text('0');
			$('#payam-bulk-count-fail').text('0');
			$('#payam-bulk-error-sample').text('');
			updatePreview();
			$('#payam-bulk-send-modal').show();
		});

		$(document).on('change', '.payam-bulk-channel-check', updatePreview);
		$(document).on('input', '#payam-bulk-batch-size, #payam-bulk-delay', updatePreview);

		// Platform master <-> children sync
		$(document).on('change', '.payam-bulk-platform-master', function () {
			var p = $(this).data('platform');
			$('.payam-bulk-channel-check[data-platform="' + p + '"]')
				.prop('checked', this.checked);
			updatePreview();
		});

		$(document).on('change', '.payam-bulk-channel-check', function () {
			var p     = $(this).data('platform');
			var $all  = $('.payam-bulk-channel-check[data-platform="' + p + '"]');
			var allOn = $all.length > 0 && $all.length === $all.filter(':checked').length;
			$('.payam-bulk-platform-master[data-platform="' + p + '"]').prop('checked', allOn);
		});

		// Global select / deselect links
		$(document).on('click', '#payam-bulk-select-all', function (e) {
			e.preventDefault();
			$('.payam-bulk-channel-check, .payam-bulk-platform-master').prop('checked', true);
			updatePreview();
		});
		$(document).on('click', '#payam-bulk-deselect-all', function (e) {
			e.preventDefault();
			$('.payam-bulk-channel-check, .payam-bulk-platform-master').prop('checked', false);
			updatePreview();
		});

		// Pill "is-selected" sync + cron-warn label visibility
		function syncPillSelection() {
			$('.payam-bulk-pill').removeClass('is-selected');
			$('input[name="payam_bulk_schedule"]:checked').closest('.payam-bulk-pill').addClass('is-selected');
		}
		syncPillSelection();

		// Disable queue-based options when cron is inactive
		if (! payam_ps.cron_active) {
			$('input[name="payam_bulk_schedule"][value="now"], input[name="payam_bulk_schedule"][value="schedule"]').prop('disabled', true);
			$('#payam-bulk-schedule-now-label, #payam-bulk-schedule-schedule-label').css('opacity', '0.55');
		} else {
			// Cron healthy → hide red «نیازمندکرون جاب» hint
			$('.payam-bulk-pill-warn').hide();
		}

		// Hide cron-dependent fields on init (fast is default)
		$('#payam-cron-required-fields').hide();

		$(document).on('change', 'input[name="payam_bulk_schedule"]', function () {
			var val = $(this).val();
			$('#payam-bulk-schedule-picker').toggle(val === 'schedule');
			$('#payam-cron-required-fields').toggle(val !== 'fast');
			syncPillSelection();
		});

		// Jalali date/time picker for the "specific time" method.
		initJalaliPicker();

		// Result counter helper
		function renderResultCounters(ok, fail, errMsg) {
			$('#payam-bulk-count-ok').text(ok);
			$('#payam-bulk-count-fail').text(fail);
			if (errMsg) {
				$('#payam-bulk-error-sample').text(errMsg).parent().show();
			} else {
				$('#payam-bulk-error-sample').text('').parent().hide();
			}
			$('#payam-bulk-result-counters').toggle((ok + fail) > 0);
		}
		// Expose so the existing send handlers can call it.
		window.payamBulkRenderCounters = renderResultCounters;

		function closeBulkModal() {
			$('#payam-bulk-send-modal').hide();
			$('#payam-bulk-send-result').html('');
		}

		$('#payam-bulk-modal-close, #payam-bulk-modal-cancel').on('click', closeBulkModal);

		// Close when clicking the overlay backdrop (outside the modal box).
		$(document).on('click', '#payam-bulk-send-modal', function (e) {
			if ($(e.target).is('#payam-bulk-send-modal')) {
				closeBulkModal();
			}
		});

		$('#payam-bulk-send-confirm').on('click', function () {
			var $btn         = $(this);
			var postIds      = $('#payam-bulk-send-modal').data('post-ids') || [];
			var channelIds   = $('.payam-bulk-channel-check:checked').map(function () { return $(this).val(); }).get();
			var batchSize    = parseInt($('#payam-bulk-batch-size').val()) || 5;
			var delay        = parseInt($('#payam-bulk-delay').val()) || 60;
			var scheduleType = $('input[name="payam_bulk_schedule"]:checked').val();
			var scheduleAt   = 0;

			if (scheduleType === 'schedule') {
				var dt = $('#payam-bulk-schedule-at').val();
				if (! dt) {
					alert('لطفاً تاریخ و ساعت ارسال را انتخاب کنید.');
					return;
				}
				// dt is "YYYY-MM-DDTHH:MM" (Gregorian local wall-clock) written by the
				// Jalali picker — identical to the old datetime-local pipeline.
				scheduleAt = Math.floor(new Date(dt).getTime() / 1000);
			}

			if (! channelIds.length) {
				alert('حداقل یک کانال انتخاب کنید.');
				return;
			}

			$btn.prop('disabled', true).text('در حال ارسال...');
			$('#payam-bulk-send-result').html('');

			if (scheduleType === 'fast') {
				$.post(payam_ps.ajaxurl, {
					action:      'payam_bulk_fast_send',
					nonce:       payam_ps.nonce,
					post_ids:    postIds,
					channel_ids: channelIds,
				}, function (res) {
					$btn.prop('disabled', false).text('ارسال');
					if (res.success) {
						var s   = parseInt(res.data.success_count, 10) || 0;
						var f   = parseInt(res.data.failed_count, 10) || 0;
						var err = res.data.first_error_message || res.data.error_sample || (f > 0 ? 'مشکل در ارسال' : '');
						renderResultCounters(s, f, err);
					} else {
						renderResultCounters(0, 1, (res.data && (res.data.message || res.data)) || 'خطا');
					}
				}).fail(function () {
					$btn.prop('disabled', false).text('ارسال');
					renderResultCounters(0, 1, 'خطای شبکه');
				});
				return;
			}

			$.post(payam_ps.ajaxurl, {
				action:        'payam_bulk_send_enqueue',
				nonce:         payam_ps.nonce,
				post_ids:      postIds,
				channel_ids:   channelIds,
				batch_size:    batchSize,
				delay_seconds: delay,
				schedule_at:   scheduleAt,
			}, function (res) {
				$btn.prop('disabled', false).text('ارسال');
				if (res.success) {
					var total    = parseInt(res.data.total_items, 10) || 0;
					var logsUrl  = payam_ps.logs_url + '&tab=bulk_jobs';
					$('#payam-bulk-send-result').show().html(
						'<span style="color:#00a32a">✓ ' + total + ' آیتم در صف ثبت شد. ' +
						'<a href="' + logsUrl + '">مشاهده وضعیت</a></span>'
					);
					renderResultCounters(total, 0, '');
				} else {
					renderResultCounters(0, 1, (res.data && (res.data.message || res.data)) || 'خطا');
				}
			}).fail(function () {
				$btn.prop('disabled', false).text('ارسال');
				renderResultCounters(0, 1, 'خطای شبکه');
			});
		});
	}

	/* ── Jalali (Persian) date/time picker for the bulk-schedule modal ──────
	 *
	 * Timing-safe by design: the picker only writes a Gregorian wall-clock
	 * string "YYYY-MM-DDTHH:MM" into the hidden #payam-bulk-schedule-at input.
	 * The confirm handler then runs the SAME Math.floor(new Date(dt)/1000) as
	 * the old native datetime-local field, so the resulting timestamp is
	 * identical — no timezone shift or miscalculation is introduced.
	 */
	function initJalaliPicker() {
		var $display = $('#payam-bulk-schedule-display');
		var $hidden  = $('#payam-bulk-schedule-at');
		var $pop     = $('#payam-jdt-pop');

		// Bail if markup or the converter library is missing.
		if (! $display.length || ! $pop.length || typeof window.jalaali === 'undefined') {
			return;
		}

		var L = (payam_ps && payam_ps.jalali) ? payam_ps.jalali : {};
		var MONTHS   = L.months   || ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
		var WEEKDAYS = L.weekdays || ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

		function pad2(n) { return (n < 10 ? '0' : '') + n; }

		// view = the Jalali month currently displayed; sel = chosen date/time.
		var view = {};
		var sel  = {};

		function initStateFromHidden() {
			var now = new Date();
			var jNow = window.jalaali.toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
			var dt = $hidden.val();
			if (dt) {
				// "YYYY-MM-DDTHH:MM" → parse as local wall-clock components.
				var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(dt);
				if (m) {
					var j = window.jalaali.toJalaali(+m[1], +m[2], +m[3]);
					sel = { jy: j.jy, jm: j.jm, jd: j.jd, hh: +m[4], mm: +m[5] };
				}
			}
			if (! sel.jy) {
				sel = { jy: jNow.jy, jm: jNow.jm, jd: jNow.jd, hh: now.getHours(), mm: now.getMinutes() };
			}
			view = { jy: sel.jy, jm: sel.jm };
		}

		// Saturday-first weekday index (0=Sat .. 6=Fri) for a Jalali date.
		function jWeekday(jy, jm, jd) {
			var g = window.jalaali.toGregorian(jy, jm, jd);
			var dow = new Date(g.gy, g.gm - 1, g.gd).getDay(); // 0=Sun..6=Sat
			return (dow + 1) % 7;
		}

		function renderTimeOptions(name, count, current) {
			var html = '';
			for (var i = 0; i < count; i++) {
				html += '<option value="' + i + '"' + (i === current ? ' selected' : '') + '>' + pad2(i) + '</option>';
			}
			return '<select class="payam-jdt-' + name + '">' + html + '</select>';
		}

		function render() {
			var jToday = window.jalaali.toJalaali(new Date());
			var monthLen = window.jalaali.jalaaliMonthLength(view.jy, view.jm);
			var lead = jWeekday(view.jy, view.jm, 1);

			var html = '';
			html += '<div class="payam-jdt-head">';
			html += '<button type="button" class="payam-jdt-nav" data-dir="-1">‹</button>';
			html += '<span class="payam-jdt-title">' + MONTHS[view.jm - 1] + ' ' + view.jy + '</span>';
			html += '<button type="button" class="payam-jdt-nav" data-dir="1">›</button>';
			html += '</div>';

			html += '<div class="payam-jdt-grid">';
			for (var w = 0; w < 7; w++) {
				html += '<span class="payam-jdt-wd">' + WEEKDAYS[w] + '</span>';
			}
			for (var b = 0; b < lead; b++) {
				html += '<span class="payam-jdt-day is-empty"></span>';
			}
			for (var d = 1; d <= monthLen; d++) {
				var cls = 'payam-jdt-day';
				if (view.jy === sel.jy && view.jm === sel.jm && d === sel.jd) cls += ' is-selected';
				if (view.jy === jToday.jy && view.jm === jToday.jm && d === jToday.jd) cls += ' is-today';
				html += '<button type="button" class="' + cls + '" data-day="' + d + '">' + d + '</button>';
			}
			html += '</div>';

			html += '<div class="payam-jdt-time">';
			html += '<span class="payam-jdt-time-label">ساعت</span>';
			html += renderTimeOptions('hh', 24, sel.hh);
			html += '<span class="payam-jdt-colon">:</span>';
			html += renderTimeOptions('mm', 60, sel.mm);
			html += '</div>';

			html += '<div class="payam-jdt-foot">';
			html += '<button type="button" class="payam-jdt-today">' + (L.today || 'امروز') + '</button>';
			html += '<button type="button" class="payam-jdt-ok">تأیید</button>';
			html += '</div>';

			$pop.html(html);
		}

		// Flip the popup above the field when there isn't enough room below it
		// (measured against the scrolling modal box, falling back to viewport).
		function positionPop() {
			$pop.removeClass('is-above');
			var dispRect = $display[0].getBoundingClientRect();
			var popH     = $pop.outerHeight();
			var $box     = $display.closest('.payam-bulk-modal-inner');
			var topEdge, bottomEdge;
			if ($box.length) {
				var bRect = $box[0].getBoundingClientRect();
				topEdge    = bRect.top;
				bottomEdge = bRect.bottom;
			} else {
				topEdge    = 0;
				bottomEdge = window.innerHeight || document.documentElement.clientHeight;
			}
			var spaceBelow = bottomEdge - dispRect.bottom;
			var spaceAbove = dispRect.top - topEdge;
			if (spaceBelow < popH + 12 && spaceAbove > spaceBelow) {
				$pop.addClass('is-above');
			}
		}

		function open() {
			initStateFromHidden();
			render();
			$pop.show();
			positionPop();
		}

		function close() {
			$pop.hide();
		}

		function commit() {
			var g = window.jalaali.toGregorian(sel.jy, sel.jm, sel.jd);
			// Hidden value: Gregorian local wall-clock — fed into new Date(dt).
			$hidden.val(g.gy + '-' + pad2(g.gm) + '-' + pad2(g.gd) + 'T' + pad2(sel.hh) + ':' + pad2(sel.mm));
			// Display value: Jalali for the user.
			$display.val(sel.jy + '/' + pad2(sel.jm) + '/' + pad2(sel.jd) + ' - ' + pad2(sel.hh) + ':' + pad2(sel.mm));
			close();
		}

		// Open on display click / focus.
		$display.on('click focus', function () {
			if ($pop.is(':visible')) return;
			open();
		});

		// Keep clicks inside the popup from bubbling to the outside-close handler.
		$pop.on('click', function (e) { e.stopPropagation(); });

		// Month navigation.
		$pop.on('click', '.payam-jdt-nav', function () {
			var dir = parseInt($(this).data('dir'), 10);
			view.jm += dir;
			if (view.jm < 1) { view.jm = 12; view.jy -= 1; }
			if (view.jm > 12) { view.jm = 1; view.jy += 1; }
			// Clamp selected day if the new month is shorter.
			var len = window.jalaali.jalaaliMonthLength(view.jy, view.jm);
			if (view.jy === sel.jy && view.jm === sel.jm && sel.jd > len) sel.jd = len;
			render();
		});

		// Day selection (does not close — lets the user adjust time first).
		$pop.on('click', '.payam-jdt-day', function () {
			var d = parseInt($(this).data('day'), 10);
			if (! d) return;
			sel.jy = view.jy; sel.jm = view.jm; sel.jd = d;
			$pop.find('.payam-jdt-day').removeClass('is-selected');
			$(this).addClass('is-selected');
		});

		// Time changes.
		$pop.on('change', '.payam-jdt-hh', function () { sel.hh = parseInt($(this).val(), 10) || 0; });
		$pop.on('change', '.payam-jdt-mm', function () { sel.mm = parseInt($(this).val(), 10) || 0; });

		// "Today/now" shortcut.
		$pop.on('click', '.payam-jdt-today', function () {
			var now = new Date();
			var j = window.jalaali.toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
			sel = { jy: j.jy, jm: j.jm, jd: j.jd, hh: now.getHours(), mm: now.getMinutes() };
			view = { jy: sel.jy, jm: sel.jm };
			render();
		});

		// Confirm.
		$pop.on('click', '.payam-jdt-ok', function () { commit(); });

		// Close on outside click / Escape.
		$(document).on('click', function (e) {
			if (! $pop.is(':visible')) return;
			if ($(e.target).closest('#payam-bulk-schedule-picker').length) return;
			close();
		});
		$(document).on('keydown', function (e) {
			if ((e.key === 'Escape' || e.keyCode === 27) && $pop.is(':visible')) close();
		});
	}

}(jQuery));
