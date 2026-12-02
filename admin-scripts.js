/**
 * Payam Admin Scripts – v2
 */
(function ($) {
	'use strict';

	$(function () {
		initAccordionToggles();
		initPlatformToggle();
		initTestSend();
		initTestConnection();
		initTaxonomyTermsLoader();
		initCustomButtonsBuilder();
		initProxyOverrideToggle();
		initProxyTypeToggle();
		initCompositeLimitGuard();
		initChannelFormAjax();
		initTemplateFormAjax();
		initPlaceholderTiles();
		initPlaceholderHelp();
		initPostTypeTagFilter();
		initLivePreview();
		initChannelListActions();
		initPostSendButtons();
		initProductSendButtons();
		initOrderSendButtons();
		initLogDetails();
		initProxySettingsForm();
		initCustomMessageModal();
		initMarkdownToolbar();
		initEmojiPicker();
		initWcTriggerVisibility();
		initDemoChannelTest();
		initQueueTab();
		initLogsPage();
		initCronPage();
		initBulkJobsTab();
		initDebugRunner();
		initReceiverTypeHelp();
		initRandomSendForm();
		initScheduleTypeFields();
		initTesterPage();
		initTesterStatus();
	});

	/* ── Advanced schedule fields (interval | daily times + weekdays) ──────── */
	function initScheduleTypeFields() {
		function timeRowHtml() {
			return '<div class="payam-time-row" style="margin-bottom:6px;">' +
				'<input type="time" class="payam-time-input"> ' +
				'<button type="button" class="button button-small payam-time-remove">&times;</button></div>';
		}

		function syncTimes($wrap) {
			var vals = [];
			$wrap.find('.payam-time-input').each(function () {
				var v = $(this).val();
				if (v) { vals.push(v); }
			});
			$wrap.closest('td').find('.payam-send-times').val(vals.join(','));
		}

		// Repost send-mode: sweep ("all products") modes get a batch-size field + note.
		function applyRsSendMode() {
			var $sel = $('#rs-send-mode');
			if (!$sel.length) return;
			var sweep = ($sel.val() || '').indexOf('all') === 0;
			$('#payam-rs-batch-row').toggle(sweep);
			$('.payam-rs-sweep-note').toggle(sweep);
		}
		$(document).on('change', '#rs-send-mode', applyRsSendMode);
		applyRsSendMode();

		// Toggle interval vs daily rows within the same form.
		$(document).on('change', '.payam-sched-type', function () {
			var $form = $(this).closest('form');
			var daily = $form.find('.payam-sched-type:checked').val() === 'daily';
			$form.find('.payam-sched-interval').toggle(!daily);
			$form.find('.payam-sched-daily').toggle(daily);
			// Drop any leftover times when switching to interval so they aren't persisted.
			if (!daily) {
				$form.find('.payam-send-times').val('');
			}
		});

		// Add a time row.
		$(document).on('click', '.payam-time-add', function () {
			$(this).closest('td').find('.payam-times-wrap').append(timeRowHtml());
		});

		// Remove a time row (keep at least one).
		$(document).on('click', '.payam-time-remove', function () {
			var $wrap = $(this).closest('.payam-times-wrap');
			$(this).closest('.payam-time-row').remove();
			if (!$wrap.find('.payam-time-row').length) {
				$wrap.append(timeRowHtml());
			}
			syncTimes($wrap);
		});

		// Keep the hidden CSV in sync with the visible time inputs.
		$(document).on('change input', '.payam-time-input', function () {
			syncTimes($(this).closest('.payam-times-wrap'));
		});

		// Initial sync from any pre-filled inputs (edit mode).
		$('.payam-times-wrap').each(function () {
			var $wrap = $(this);
			if ($wrap.find('.payam-time-input').filter(function () { return !!this.value; }).length) {
				syncTimes($wrap);
			}
		});
	}

	/* ── Tester Page (payam-tester) ───────────────────────────────────── */
	function initTesterPage() {
		var $cards = $('.payam-tester-card');
		if (!$cards.length) return;

		$(document).on('click', '.payam-tester-btn[data-platform]', function () {
			var $btn = $(this);
			if ($btn.prop('disabled') || $btn.hasClass('is-loading')) return;

			var platform = $btn.data('platform');
			var $card    = $btn.closest('.payam-tester-card');
			var $err     = $card.find('.payam-tester-error');
			var originalText = $btn.text();

			$btn.prop('disabled', true).addClass('is-loading').text(payam_text.sending || '...');
			$err.hide().text('');

			$.post(payam.ajaxurl, {
				action:   'payam_test_demo_channel',
				nonce:    payam.nonce,
				platform: platform
			}, function (res) {
				if (res && res.success) {
					var url = (res.data && res.data.view_url) ? res.data.view_url : '#';
					var $a = $('<a/>', {
						'class':  'payam-tester-btn payam-tester-btn-view',
						'href':   url,
						'target': '_blank',
						'rel':    'noopener noreferrer',
						'text':   'مشاهده پست'
					});
					$btn.replaceWith($a);
				} else {
					var msg = (res && res.data) ? res.data : (payam_text.send_failed || 'خطا');
					$btn.prop('disabled', false).removeClass('is-loading').text(originalText);
					$err.show().text(msg);
					setTimeout(function () { $err.fadeOut(300); }, 5000);
				}
			}).fail(function () {
				$btn.prop('disabled', false).removeClass('is-loading').text(originalText);
				$err.show().text(payam_text.error || 'خطا');
				setTimeout(function () { $err.fadeOut(300); }, 5000);
			});
		});
	}

	/* ── Tester page – live per-platform connection status ────────────── */
	function initTesterStatus() {
		var $rows = $('.payam-tester-status-row');
		if (!$rows.length) return;

		function checkRow($row) {
			var platform = $row.data('platform');
			var $dot = $row.find('.payam-tester-status-dot');
			var $txt = $row.find('.payam-tester-status-text');
			var $lat = $row.find('.payam-tester-status-latency');

			$dot.attr('class', 'payam-tester-status-dot is-checking');
			$txt.removeClass('is-error').text('در حال بررسی…');
			$lat.text('');

			$.post(payam.ajaxurl, {
				action:   'payam_tester_status',
				nonce:    payam.nonce,
				platform: platform
			}).done(function (res) {
				if (res && res.success && res.data && res.data.ok) {
					$dot.attr('class', 'payam-tester-status-dot is-ok');
					$txt.removeClass('is-error').text('متصل');
					$lat.text(res.data.latency_ms + ' ms');
				} else {
					var msg = (res && res.data && res.data.error) ? res.data.error : 'خطای اتصال';
					$dot.attr('class', 'payam-tester-status-dot is-error');
					$txt.addClass('is-error').text(msg);
					$lat.text('');
				}
			}).fail(function () {
				$dot.attr('class', 'payam-tester-status-dot is-error');
				$txt.addClass('is-error').text('خطای شبکه');
				$lat.text('');
			});
		}

		function checkAll() {
			$rows.each(function () { checkRow($(this)); }); // fired concurrently
		}

		checkAll(); // auto-run on page load
		$(document).on('click', '.payam-tester-refresh', checkAll);
	}

	/* ── Receiver type – swap chat_id help text ───────────────────────── */
	function initReceiverTypeHelp() {
		var $select = $('#payam-receiver-type');
		if (!$select.length) return;

		function applyReceiverType(type) {
			$('.payam-chatid-help').hide();
			$('.payam-chatid-help-' + type).show();
		}

		applyReceiverType($select.val());
		$select.on('change', function () {
			applyReceiverType($(this).val());
		});
	}

	/* ── Random Send – post types follow channel selection ────────────── */
	function initRandomSendForm() {
		var $channel = $('#rs-channel');
		if (!$channel.length) return;

		function syncPostTypes() {
			var chId = parseInt($channel.val(), 10);
			var types = (window.payamRsChannelTypes && chId && payamRsChannelTypes[chId]) ? payamRsChannelTypes[chId] : [];
			$('#rs-post-types-wrap input[type="checkbox"]').each(function () {
				var val = $(this).val();
				var inChannel = types.indexOf(val) !== -1;
				$(this).prop('checked', inChannel).prop('disabled', !inChannel);
			});
		}

		$channel.on('change', syncPostTypes);
		syncPostTypes();
	}

	/* ── Accordion toggles ─────────────────────────────────────────────── */
	function initAccordionToggles() {
		$(document).on('click', '.payam-accordion-toggle', function () {
			var $content = $(this).next('.payam-accordion-content');
			$content.slideToggle(200);
			$(this).find('.dashicons').toggleClass('dashicons-arrow-down-alt2 dashicons-arrow-up-alt2');
		});
	}

	/* ── Platform radio – show/hide platform-specific fields ──────────── */
	function initPlatformToggle() {
		function applyPlatform(platform) {
			// image_position + gallery_mode: Telegram only
			$('.payam-telegram-only').toggle(platform === 'telegram');
			// disable_link_preview: Telegram + Bale only
			$('.payam-telegram-bale-only').toggle(platform === 'telegram' || platform === 'bale');
			// buttons sections: hidden for Eitaa (no button support at all)
			$('.payam-buttons-section').toggle(platform !== 'eitaa');
			// legacy: still hide any remaining payam-no-rubika elements
			$('.payam-no-rubika').toggle(platform !== 'rubika');
			// button sections are shown for Telegram/Bale/Rubika; Rubika shows a plain-text note
			$('.payam-rubika-note').toggle(platform === 'rubika');
			// gallery buttons carrier-text row: only in 'separate' mode (and TG/Bale)
			applyGalleryButtonsMode();
			// tutorial video: swap the embed to the selected platform's video
			applyPlatformVideo(platform);
		}

		function applyGalleryButtonsMode() {
			var platform = $('input[name="platform"]:checked').val();
			var mode = $('input[name="gallery_buttons_mode"]:checked').val();
			var platformOk = platform === 'telegram' || platform === 'bale';
			$('#payam-gallery-buttons-text-row').toggle(platformOk && mode === 'separate');
		}

		// The embed markup is rendered server-side (Admin::render_aparat_embed);
		// here we only swap the iframe src to the selected platform's video.
		function applyPlatformVideo(platform) {
			var $box = $('#payam-platform-video');
			if (!$box.length) return;
			var hashes = $box.data('hashes') || {};
			var hash = hashes[platform] || '';
			var $iframe = $box.find('iframe');
			$box.closest('.payam-platform-video-section').toggle(!!hash && !!$iframe.length);
			if (!hash || !$iframe.length) return;
			var src = 'https://www.aparat.com/video/video/embed/videohash/' + hash + '/vt/frame';
			if ($iframe.attr('src') !== src) $iframe.attr('src', src);
		}

		$('input[name="platform"]').on('change', function () {
			applyPlatform($(this).val());
		});

		$('input[name="gallery_buttons_mode"]').on('change', applyGalleryButtonsMode);

		// On load
		var current = $('input[name="platform"]:checked').val();
		if (current) applyPlatform(current);
	}

	/* ── Test Send ─────────────────────────────────────────────────────── */
	function initTestSend() {
		if (! $('#payam-test-send').length) {
			return; // Not on channel edit page
		}

		function updateTestSendBtn() {
			var token  = $('#ch_token').val() || '';
			var chatId = $('#ch_chat_id').val() || '';
			$('#payam-test-send').prop('disabled', ! (token.trim() && chatId.trim()));
		}

		$('#ch_token, #ch_chat_id').on('input', updateTestSendBtn);
		updateTestSendBtn();

		$('#payam-test-send').on('click', function () {
			var $btn    = $(this);
			var $result = $('#payam-test-send-result');
			var token   = $('#ch_token').val().trim();
			var chatId  = $('#ch_chat_id').val().trim();
			var platform = $('input[name="platform"]:checked').val() || 'telegram';

			$btn.prop('disabled', true).text(payam_text.testing);
			$result.hide();

			$.post(payam.ajaxurl, {
				action:   'payam_test_channel_send',
				nonce:    payam.nonce,
				token:    token,
				chat_id:  chatId,
				platform: platform,
				proxy_override: $('#ch_proxy_override').is(':checked') ? 1 : 0,
				proxy_type:     $('#ch_proxy_type').val() || 'none',
				proxy_url:      $('input[name="proxy_url"]', '#payam-proxy-fields').val() || '',
			}, function (res) {
				$btn.prop('disabled', false).text('تست ارسال');
				updateTestSendBtn();
				$result.show();
				if (res.success) {
					$result.css('color', '#00a32a').text(res.data || payam_text.test_success);
				} else {
					$result.css('color', '#d63638').text(payam_text.test_failed + ': ' + (res.data || ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text('تست ارسال');
				updateTestSendBtn();
				$result.show().css('color', '#d63638').text(payam_text.error);
			});
		});
	}

	/* ── Demo Channel Tester ──────────────────────────────────────────── */
	function initDemoChannelTest() {
		var demoPlatforms = ['telegram', 'bale', 'rubika', 'eitaa'];

		function updateDemoBtn() {
			var platform = $('input[name="platform"]:checked').val() || '';
			$('#payam-test-demo').prop('disabled', demoPlatforms.indexOf(platform) === -1);
		}

		$(document).on('change', 'input[name="platform"]', updateDemoBtn);
		updateDemoBtn();

		$('#payam-test-demo').on('click', function () {
			var $btn    = $(this);
			var $result = $('#payam-demo-test-result');
			var platform = $('input[name="platform"]:checked').val() || '';

			$btn.prop('disabled', true).text(payam_text.testing || '...');
			$result.hide();

			$.post(payam.ajaxurl, {
				action:   'payam_test_demo_channel',
				nonce:    payam.nonce,
				platform: platform,
			}, function (res) {
				$btn.prop('disabled', false).text('🧪 تست با کانال نمونه پیام');
				updateDemoBtn();
				$result.show();
				if (res.success) {
					var msg = (res.data && res.data.message) ? res.data.message : (res.data || payam_text.test_success);
					$result.css('color', '#00a32a').text(msg);
				} else {
					$result.css('color', '#d63638').text(res.data || payam_text.test_failed);
				}
			}).fail(function () {
				$btn.prop('disabled', false).text('🧪 تست با کانال نمونه پیام');
				updateDemoBtn();
				$result.show().css('color', '#d63638').text(payam_text.error);
			});
		});
	}

	/* ── Test Connection ───────────────────────────────────────────────── */
	function initTestConnection() {
		$('#payam-test-token').on('click', function () {
			var $btn = $(this);
			var $result = $('#payam-token-test-result');
			var token = $('#ch_token').val().trim();
			var platform = $('input[name="platform"]:checked').val() || 'telegram';
			var chatId = $('#ch_chat_id').val().trim();

			if (!token) {
				$result.show().css('color', '#d63638').text(payam_text.error + ': ' + 'Token required');
				return;
			}

			$btn.prop('disabled', true).text(payam_text.testing);
			$result.hide();

			$.post(payam.ajaxurl, {
				action: 'payam_test_channel_token',
				nonce: payam.nonce,
				token: token,
				platform: platform,
				chat_id: chatId,
				proxy_override: $('#ch_proxy_override').is(':checked') ? 1 : 0,
				proxy_type:     $('#ch_proxy_type').val() || 'none',
				proxy_url:      $('input[name="proxy_url"]', '#payam-proxy-fields').val() || '',
			}, function (res) {
				$btn.prop('disabled', false).text('تست اتصال');
				$result.show();
				if (res.success) {
					$result.css('color', '#00a32a').text(payam_text.test_success);
				} else {
					$result.css('color', '#d63638').text(payam_text.test_failed + ': ' + (res.data || ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text('تست اتصال');
				$result.show().css('color', '#d63638').text(payam_text.error);
			});
		});
	}

	/* ── Taxonomy → Terms loader ───────────────────────────────────────── */
	function initTaxonomyTermsLoader() {
		$('#payam-filter-taxonomy').on('change', function () {
			var taxonomy = $(this).val();
			var $row = $('#payam-terms-row');
			var $container = $('#payam-terms-container');

			if (!taxonomy) {
				$row.hide();
				$container.html('');
				return;
			}

			$row.show();
			$container.html('<em>' + payam_text.loading_terms + '</em>');

			$.post(payam.ajaxurl, {
				action: 'payam_get_terms',
				nonce: payam.nonce,
				taxonomy: taxonomy,
			}, function (res) {
				if (res.success) {
					$container.html(res.data);
				} else {
					$container.html('<em>' + payam_text.error + '</em>');
				}
			});
		});
	}

	/* ── Custom buttons builder ────────────────────────────────────────── */
	function initCustomButtonsBuilder() {
		var $container = $('#payam-custom-buttons');
		var index = $container.find('.payam-custom-button-row').length;

		$('#payam-add-custom-button').on('click', function () {
			var row = '<div class="payam-custom-button-row">'
				+ '<input type="text" name="custom_buttons[' + index + '][label]" placeholder="Button label" class="regular-text">'
				+ '<input type="url"  name="custom_buttons[' + index + '][url]"   placeholder="URL" class="regular-text">'
				+ '<label><input type="checkbox" name="custom_buttons[' + index + '][active]" value="1" checked> فعال</label>'
				+ '<button type="button" class="button button-small payam-remove-button">حذف</button>'
				+ '</div>';
			$container.append(row);
			index++;
		});

		$(document).on('click', '.payam-remove-button', function () {
			$(this).closest('.payam-custom-button-row').remove();
		});
	}

	/* ── Proxy override toggle ─────────────────────────────────────────── */
	function initProxyOverrideToggle() {
		$('#ch_proxy_override').on('change', function () {
			$('#payam-proxy-fields').toggle(this.checked);
		});
	}

	/* ── Composite mode forces image limit >= 2, reveals fill-mode row ── */
	function initCompositeLimitGuard() {
		var $limit = $('#ch_gallery_limit');
		if (!$limit.length) return;

		function applyComposite() {
			var on = $('input[name="gallery_composite"]:checked').val() === '1';
			if (on) {
				$limit.attr('min', '2');
				if (parseInt($limit.val(), 10) < 2) $limit.val(2);
			} else {
				$limit.attr('min', '1');
			}
			// fill-mode choice only matters when the composite image is built
			$('#payam-fill-mode-row').toggle(on);
		}

		function applyCustomGrid() {
			var custom = $('input[name="gallery_fill_mode"]:checked').val() === 'custom';
			$('#payam-custom-grid-fields').toggle(custom);
		}

		$('input[name="gallery_composite"]').on('change', applyComposite);
		$('input[name="gallery_fill_mode"]').on('change', applyCustomGrid);
		applyComposite();
		applyCustomGrid();
	}

	/* ── Global proxy type toggle ─────────────────────────────────────── */
	function initProxyTypeToggle() {
		function applyProxyType(val) {
			$('.payam-proxy-url-row').toggle(val === 'http_proxy');
			$('.payam-google-script-row').toggle(val === 'google_script');
		}

		$('#payam-proxy-type').on('change', function () {
			applyProxyType($(this).val());
		});

		var initial = $('#payam-proxy-type').val();
		if (initial) applyProxyType(initial);
	}

	/* ── Channel form AJAX save ────────────────────────────────────────── */
	function initChannelFormAjax() {
		var $form = $('#payam-channel-form');
		if (!$form.length) return;

		$form.on('submit', function (e) {
			e.preventDefault();

			var $btn = $form.find('.payam-save-channel-btn');
			var $status = $form.find('.payam-save-status');

			$btn.prop('disabled', true);
			$status.show().css('color', '#666').text(payam_text.saving);

			var data = $form.serialize();
			data += '&action=payam_save_channel&nonce=' + payam.nonce;

			$.post(payam.ajaxurl, data, function (res) {
				$btn.prop('disabled', false);
				if (res.success) {
					$status.css('color', '#00a32a').text(payam_text.saved);
					if (res.data && res.data.redirect) {
						setTimeout(function () {
							window.location.href = res.data.redirect;
						}, 800);
					}
				} else {
					$status.css('color', '#d63638').text(payam_text.error + ': ' + (res.data || ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false);
				$status.css('color', '#d63638').text(payam_text.error);
			});
		});
	}

	/* ── Template form AJAX save ───────────────────────────────────────── */
	function initTemplateFormAjax() {
		var $form = $('#payam-template-form');
		if (!$form.length) return;

		$form.on('submit', function (e) {
			e.preventDefault();

			var $btn = $form.find('[type=submit]');
			var $status = $form.find('.payam-save-status');

			$btn.prop('disabled', true);
			$status.show().css('color', '#666').text(payam_text.saving);

			var data = $form.serialize();
			data += '&action=payam_save_template&nonce=' + payam.nonce;

			$.post(payam.ajaxurl, data, function (res) {
				$btn.prop('disabled', false);
				if (res.success) {
					$status.css('color', '#00a32a').text(payam_text.saved);
					if (res.data && res.data.redirect) {
						setTimeout(function () {
							window.location.href = res.data.redirect;
						}, 800);
					}
				} else {
					$status.css('color', '#d63638').text(payam_text.error + ': ' + (res.data || ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false);
				$status.css('color', '#d63638').text(payam_text.error);
			});
		});
	}

	/* ── Placeholder tile click: insert at cursor + visual feedback ────── */
	function initPlaceholderTiles() {
		$(document).on('click', '.payam-tag-tile', function (e) {
			// Clicking the "?" help badge must not insert the tag.
			if ($(e.target).closest('.payam-tile-help').length) return;

			var tag = $(this).data('tag');
			var $textarea = $('#tpl_content');
			if (!$textarea.length || !tag) return;

			// Insert tag at cursor position
			var el = $textarea[0];
			var pos = el.selectionStart;
			var val = $textarea.val();
			$textarea.val(val.slice(0, pos) + tag + val.slice(pos));

			// Position cursor after the inserted tag (or between open/close tags)
			var newPos = pos + tag.length;
			// For conditional tags like [if_in_stock][/if_in_stock], park cursor between the pair
			var closeIdx = tag.indexOf('][/');
			if (closeIdx !== -1) {
				newPos = pos + closeIdx + 1; // right after the first ']'
			}
			el.selectionStart = el.selectionEnd = newPos;
			$textarea.focus();

			// Flash tile green briefly
			var $tile = $(this);
			$tile.addClass('payam-tile-copied');

			// Show "✓" overlay badge
			var $badge = $('<span class="payam-tile-copied-badge">✓</span>');
			$tile.append($badge);
			setTimeout(function () {
				$tile.removeClass('payam-tile-copied');
				$badge.remove();
			}, 900);
		});
	}

	/* ── Help "?" badge on complex tiles: show docs popover ────────────── */
	function initPlaceholderHelp() {
		function closeHelpPop() {
			$('.payam-help-pop').remove();
			$('.payam-tile-help.is-open').removeClass('is-open');
		}

		function openHelpPop($badge) {
			closeHelpPop();
			var text = $badge.data('help');
			if (!text) return;

			var $pop = $('<div class="payam-help-pop" role="tooltip"></div>');
			// Render newlines as line breaks; text() first keeps it safe from HTML injection.
			$pop.text(String(text));
			$pop.html($pop.html().replace(/\n/g, '<br>'));

			$('body').append($pop);
			$badge.addClass('is-open');

			// Position under the badge, clamped to viewport.
			var rect = $badge[0].getBoundingClientRect();
			var popW = $pop.outerWidth();
			var top  = rect.bottom + window.scrollY + 8;
			var left = rect.left + window.scrollX + (rect.width / 2) - (popW / 2);
			var margin = 8;
			if (left < margin) left = margin;
			var maxLeft = window.scrollX + document.documentElement.clientWidth - popW - margin;
			if (left > maxLeft) left = maxLeft;

			$pop.css({ top: top + 'px', left: left + 'px' });
		}

		$(document).on('click', '.payam-tile-help', function (e) {
			e.preventDefault();
			e.stopPropagation();
			var $badge = $(this);
			if ($badge.hasClass('is-open')) {
				closeHelpPop();
			} else {
				openHelpPop($badge);
			}
		});

		// Keyboard activation (Enter / Space) on the focusable badge.
		$(document).on('keydown', '.payam-tile-help', function (e) {
			if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
				e.preventDefault();
				e.stopPropagation();
				$(this).trigger('click');
			}
		});

		// Close on outside click or Escape.
		$(document).on('click', function (e) {
			if ($(e.target).closest('.payam-help-pop, .payam-tile-help').length) return;
			closeHelpPop();
		});
		$(document).on('keydown', function (e) {
			if (e.key === 'Escape' || e.keyCode === 27) closeHelpPop();
		});
	}

	/* ── Post type selector → show/hide placeholder groups ─────────────── */
	function initPostTypeTagFilter() {
		var $select = $('#tpl_post_type');
		if (!$select.length) return;

		function filterGroups(postType) {
			var isProduct = (postType === 'product');
			var isOrder = (postType === 'shop_order');

			$('.payam-ph-group').each(function () {
				var showFor = $(this).data('show-for');
				var visible = false;

				if (showFor === 'all') {
					visible = true;
				} else if (showFor === 'generic') {
					visible = !isProduct && !isOrder;
				} else {
					visible = (showFor === postType);
				}

				$(this).toggle(visible);
			});
		}

		$select.on('change', function () {
			filterGroups($(this).val());
		});

		// Apply on page load
		filterGroups($select.val() || 'post');
	}

	/* ── Live preview ──────────────────────────────────────────────────── */
	function initLivePreview() {
		var $preview = $('#payam-message-preview');
		if (!$preview.length) return;

		function loadPreview() {
			var template_id = $('#payam-template-select').val() || 0;
			var platform = $('input[name="platform"]:checked').val() || 'telegram';
			var post_types = [];
			$('[name="post_types[]"]:checked').each(function () {
				post_types.push($(this).val());
			});
			var post_type = post_types.length ? post_types[0] : 'post';

			$preview.html('<em>' + payam_text.loading_preview + '</em>');

			$.post(payam.ajaxurl, {
				action: 'payam_preview_message',
				nonce: payam.nonce,
				template_id: template_id,
				post_type: post_type,
				platform: platform,
			}, function (res) {
				if (res.success) {
					$preview.html(res.data.html);
				} else {
					$preview.html('<em>' + (res.data || payam_text.error) + '</em>');
				}
			}).fail(function () {
				$preview.html('<em>' + payam_text.error + '</em>');
			});
		}

		$('#payam-refresh-preview').on('click', loadPreview);
		$('#payam-template-select').on('change', loadPreview);
		$('input[name="platform"]').on('change', loadPreview);

		// Load on page init if a template is already selected
		if ($('#payam-template-select').val() > 0) {
			loadPreview();
		}
	}

	/* ── Channel list: toggle / delete ────────────────────────────────── */
	function initChannelListActions() {
		// Toggle active status
		$(document).on('click', '.payam-toggle-channel', function () {
			var $btn = $(this);
			var id = $btn.data('id');

			$.post(payam.ajaxurl, {
				action: 'payam_toggle_channel',
				nonce: payam.nonce,
				channel_id: id,
			}, function (res) {
				if (res.success) {
					location.reload();
				}
			});
		});

		// Delete channel
		$(document).on('click', '.payam-delete-channel', function () {
			var $btn = $(this);
			var id = $btn.data('id');
			var name = $btn.data('name');

			if (!confirm(payam_text.confirm_delete.replace('%s', name))) return;

			$.post(payam.ajaxurl, {
				action: 'payam_delete_channel',
				nonce: payam.nonce,
				channel_id: id,
			}, function (res) {
				if (res.success) {
					$btn.closest('tr').fadeOut(300, function () { $(this).remove(); });
				} else {
					alert(res.data || payam_text.error);
				}
			});
		});

		// Delete template
		$(document).on('click', '.payam-delete-template', function () {
			var $btn = $(this);
			var id = $btn.data('id');
			var name = $btn.data('name');

			if (!confirm(payam_text.confirm_delete.replace('%s', name))) return;

			$.post(payam.ajaxurl, {
				action: 'payam_delete_template',
				nonce: payam.nonce,
				template_id: id,
			}, function (res) {
				if (res.success) {
					$btn.closest('tr').fadeOut(300, function () { $(this).remove(); });
				} else {
					alert(res.data || payam_text.error);
				}
			});
		});
	}

	/* ── Send post from editor metabox / list column ───────────────────── */
	function initPostSendButtons() {
		function doSend($btn, postId, postType) {
			var originalText = $btn.text();
			$btn.prop('disabled', true).text(payam_text.sending);

			$.post(payam.ajaxurl, {
				action: 'payam_send_post',
				nonce: payam.nonce,
				post_id: postId,
				post_type: postType,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					var $status = $btn.siblings('.payam-send-status').first();
					$status.show().css('color', '#00a32a').text(payam_text.send_success);
				} else {
					alert(payam_text.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				alert(payam_text.error);
			});
		}

		$(document).on('click', '.payam-send-post', function () {
			var $btn = $(this);
			doSend($btn, $btn.data('post-id'), $btn.data('post-type'));
		});

		$(document).on('click', '.payam-send-post-row', function () {
			var $btn = $(this);
			doSend($btn, $btn.data('post-id'), $btn.data('post-type'));
		});
	}

	/* ── Send order from editor metabox ───────────────────────────────── */
	function initOrderSendButtons() {
		$(document).on('click', '.payam-send-order', function () {
			var $btn = $(this);
			var orderId = $btn.data('order-id');
			var originalText = $btn.text();

			$btn.prop('disabled', true).text(payam_text.sending);

			$.post(payam.ajaxurl, {
				action: 'payam_send_order',
				nonce: payam.nonce,
				order_id: orderId,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					var $status = $btn.closest('.payam-product-meta').find('.payam-send-status');
					$status.show().css('color', '#00a32a').text(payam_text.send_success);
				} else {
					alert(payam_text.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				alert(payam_text.error);
			});
		});
	}

	/* ── Send product from editor metabox / list column ────────────────── */
	function initProductSendButtons() {
		function doSend($btn, productId) {
			var originalText = $btn.text();
			$btn.prop('disabled', true).text(payam_text.sending);

			$.post(payam.ajaxurl, {
				action: 'payam_send_product',
				nonce: payam.nonce,
				product_id: productId,
			}, function (res) {
				$btn.prop('disabled', false).text(originalText);
				if (res.success) {
					var $status = $btn.siblings('.payam-send-status').first();
					$status.show().css('color', '#00a32a').text(payam_text.send_success);
				} else {
					alert(payam_text.send_failed + ': ' + (res.data ? res.data.message || res.data : ''));
				}
			}).fail(function () {
				$btn.prop('disabled', false).text(originalText);
				alert(payam_text.error);
			});
		}

		$(document).on('click', '.payam-send-product', function () {
			doSend($(this), $(this).data('product-id'));
		});

		$(document).on('click', '.payam-send-product-row', function () {
			doSend($(this), $(this).data('product-id'));
		});
	}

	/* ── Log details modal ─────────────────────────────────────────────── */
	function initLogDetails() {
		$(document).on('click', '.payam-view-log-details', function () {
			var logId = $(this).data('log-id');
			var $modal = $('#payam-log-modal');
			var $content = $('#payam-log-modal-content');

			$content.html('<p>Loading…</p>');
			$modal.show();

			$.post(payam.ajaxurl, {
				action: 'payam_get_log_details',
				nonce: payam.nonce,
				log_id: logId,
			}, function (res) {
				if (res.success) {
					$content.html(res.data.html);
				} else {
					$content.html('<p>' + payam_text.error + '</p>');
				}
			});
		});

		$('#payam-modal-close, .payam-modal-overlay').on('click', function (e) {
			if (e.target === this) {
				$('#payam-log-modal').hide();
			}
		});

		$(document).on('keyup', function (e) {
			if (e.key === 'Escape') {
				$('#payam-log-modal').hide();
			}
		});
	}

	/* ── Proxy settings form (on Channels page accordion) ─────────────── */
	function initProxySettingsForm() {
		$('#payam-proxy-form').on('submit', function (e) {
			e.preventDefault();
			var $btn = $(this).find('[type=submit]');
			$btn.prop('disabled', true).text(payam_text.saving);

			$.post(payam.ajaxurl, {
				action: 'payam_save_proxy',
				nonce: payam.nonce,
				proxy_type: $(this).find('[name=proxy_type]').val(),
				proxy_url: $(this).find('[name=proxy_url]').val(),
				google_script_url: $(this).find('[name=google_script_url]').val(),
			}, function (res) {
				$btn.prop('disabled', false).text('Save Proxy Settings');
				if (res.success) {
					$btn.after(' <span style="color:#00a32a">' + payam_text.saved + '</span>');
					setTimeout(function () { $btn.next('span').remove(); }, 3000);
				}
			});
		});
	}

	/* ── Custom Message Modal ─────────────────────────────────────────────── */
	function initCustomMessageModal() {
		var $modal = $('#payam-custom-msg-modal');
		if (!$modal.length) return;

		function openModal() {
			$('#payam-custom-msg-results').html('');
			$modal.show();
		}

		function closeModal() {
			$modal.hide();
		}

		$(document).on('click', '.payam-open-custom-msg-modal', openModal);
		$(document).on('click', '.payam-close-custom-msg-modal, .payam-modal-backdrop', closeModal);

		$(document).on('keyup', function (e) {
			if (e.key === 'Escape' && $modal.is(':visible')) closeModal();
		});

		$('#payam-custom-msg-send').on('click', function () {
			var message = $('#payam-custom-msg-text').val().trim();
			if (!message) {
				alert('متن پیام الزامی است.');
				return;
			}

			var channelIds = [];
			$('.payam-custom-msg-channel:checked').each(function () {
				channelIds.push($(this).val());
			});

			if (!channelIds.length) {
				alert('حداقل یک کانال را انتخاب کنید.');
				return;
			}

			var $btn = $(this);
			var $spinner = $('#payam-custom-msg-spinner');
			$btn.prop('disabled', true);
			$spinner.show();
			$('#payam-custom-msg-results').html('');

			$.post(payam.ajaxurl, {
				action: 'payam_send_custom_message',
				nonce: payam.nonce,
				message: message,
				image_url: $('#payam-custom-msg-image').val().trim(),
				channel_ids: channelIds,
				is_plain: $('#payam-custom-msg-plain').is(':checked') ? 1 : 0,
			}, function (res) {
				$btn.prop('disabled', false);
				$spinner.hide();

				if (!res.success) {
					$('#payam-custom-msg-results').html('<p style="color:red">' + (res.data || 'خطا') + '</p>');
					return;
				}

				var html = '<ul style="margin:0;padding:0;list-style:none;">';
				$.each(res.data.results, function (i, r) {
					var color = r.success ? '#00a32a' : '#d63638';
					var icon = r.success ? '✓' : '✗';
					html += '<li style="color:' + color + ';margin-bottom:4px;">' + icon + ' ' + r.channel;
					if (!r.success && r.error) html += ' – ' + r.error;
					html += '</li>';
				});
				html += '</ul>';
				$('#payam-custom-msg-results').html(html);
			});
		});
	}

	/* ── Emoji Picker ──────────────────────────────────────────────────── */
	var PAYAM_EMOJIS = [
		'❤️', '💙', '💚', '💛', '🧡', '💜', '🖤', '🤍', '💖', '💝', '😍', '🥰', '😊', '🎉', '🔥',
		'✅', '✔️', '☑️', '❌', '❎', '⭕', '🚫', '⚠️', '💯', '🏆', '⭐', '🌟', '✨', '💎', '🎯',
		'📢', '📣', '📦', '🛍️', '🛒', '💰', '💵', '🏷️', '🎁', '🎀', '📊', '📈', '📉', '🆕', '🆓',
		'👈', '👉', '👆', '👇', '➡️', '⬅️', '⬆️', '⬇️', '🔗', '📌', '📍', '🔔', '📱', '💬', '🌐',
		'⏰', '📅', '🗓️', '🔑', '🔒', '🔓', '📝', '📋', '💡', '📲', '🏅', '🎖️', '🥇', '🔴', '🟢',
	];

	function insertAtCursor(el, text) {
		var s = el.selectionStart, e = el.selectionEnd, v = el.value;
		el.value = v.slice(0, s) + text + v.slice(e);
		el.selectionStart = el.selectionEnd = s + text.length;
		el.focus();
	}

	function initEmojiPicker() {
		var $ta = $('#tpl_content');
		if (!$ta.length) return;

		// Reuse the wrapper created by initMarkdownToolbar (runs first); create otherwise.
		var $wrapper = $ta.parent('.payam-emoji-wrapper');
		if (!$wrapper.length) {
			$ta.wrap('<div class="payam-emoji-wrapper"></div>');
			$wrapper = $ta.parent();
		}

		var $btn = $('<button type="button" class="button payam-emoji-btn">😊 ایموجی ها</button>');
		var $popup = $('<div class="payam-emoji-popup"></div>').hide();

		$.each(PAYAM_EMOJIS, function (i, em) {
			$('<button type="button" class="payam-emoji-item">').text(em).appendTo($popup)
				.on('click', function () { insertAtCursor($ta[0], em); $popup.hide(); });
		});

		// Prefer the sticky toolbar; fall back to the old in-textarea placement.
		var $toolbar = $wrapper.find('.payam-md-static-toolbar');
		if ($toolbar.length) {
			$btn.appendTo($toolbar);
		} else {
			$wrapper.append($btn);
		}
		$popup.appendTo('body');

		$btn.on('click', function (e) {
			e.stopPropagation();
			// Popup is position:fixed → use viewport coords, open below the button.
			var rect = $btn[0].getBoundingClientRect();
			$popup.css({ visibility: 'hidden' }).show();
			var popupW = $popup.outerWidth();
			$popup.css({ visibility: '' }).hide();
			// Clamp inside the viewport — in RTL admin the button sits near the
			// right screen edge, where an unclamped popup gets clipped.
			var left = Math.max(8, Math.min(rect.left, window.innerWidth - popupW - 8));
			$popup.css({
				top: rect.bottom + 6,
				left: left,
				right: 'auto'
			}).toggle();
		});

		$(document).on('click', function (e) {
			if (!$(e.target).closest('.payam-emoji-popup, .payam-emoji-btn').length) {
				$popup.hide();
			}
		});
	}

	/* ── Markdown toolbar (sticky above the template editor) ───────────── */
	// Persistent bar at the top of the textarea. Inserts the canonical markers
	// (**bold** *italic* __underline__ ~~strike~~ `code` [text](url)) that
	// apply_markdown() renders per platform server-side.
	function initMarkdownToolbar() {
		var $ta = $('#tpl_content');
		if (!$ta.length) return;
		var ta = $ta[0];

		var BUTTONS = [
			{ key: 'bold',      title: 'درشت',      label: '<b>B</b>',     open: '**', close: '**', ph: 'متن' },
			{ key: 'italic',    title: 'کج',        label: '<i>I</i>',     open: '*',  close: '*',  ph: 'متن' },
			{ key: 'underline', title: 'زیرخط',     label: '<u>U</u>',     open: '__', close: '__', ph: 'متن' },
			{ key: 'strike',    title: 'خط خورده',  label: '<s>S</s>',     open: '~~', close: '~~', ph: 'متن' },
			{ key: 'code',      title: 'کد',        label: '&lt;/&gt;',    open: '`',  close: '`',  ph: 'کد' },
			{ key: 'link',      title: 'لینک',      label: '🔗',           link: true }
		];

		// Which markers each platform can actually render. Bale confirmed; the other
		// three are provisional pending the next round of per-platform send tests.
		var PLATFORM_CAPS = {
			telegram: ['bold', 'italic', 'underline', 'strike', 'code', 'link'],
			bale:     ['bold', 'italic', 'link'],
			rubika:   ['bold', 'italic', 'underline', 'strike', 'code', 'link'],
			eitaa:    []
		};

		// Wrap the textarea so the toolbar sits flush above it (initEmojiPicker
		// reuses this wrapper and appends its button into the bar).
		$ta.wrap('<div class="payam-emoji-wrapper"></div>');
		var $bar = $('<div class="payam-md-static-toolbar"></div>').insertBefore($ta);
		// Format buttons live in their own group so a platform-change rebuild
		// doesn't wipe the emoji button that shares the bar.
		var $group = $('<div class="payam-md-btn-group"></div>').appendTo($bar);
		var $platSel = $('#payam-md-platform');

		// The platform choice is never stored server-side — restore the last one.
		var PLATFORM_KEY = 'payam_md_platform';
		try {
			var saved = localStorage.getItem(PLATFORM_KEY);
			if (saved && $platSel.find('option[value="' + saved + '"]').length) {
				$platSel.val(saved);
			}
		} catch (e) {}

		// (Re)build the bar's buttons for the selected target platform. Absent selector
		// (toolbar reused elsewhere) → full button set, preserving prior behavior.
		function buildButtons() {
			var caps = $platSel.length ? (PLATFORM_CAPS[$platSel.val()] || null) : null;
			$group.empty();
			BUTTONS.forEach(function (b) {
				if (caps && caps.indexOf(b.key) === -1) { return; }
				$('<button type="button" class="payam-md-btn"></button>')
					.attr('title', b.title)
					.html(b.label)
					// mousedown preventDefault keeps the textarea selection/focus intact.
					.on('mousedown', function (e) { e.preventDefault(); })
					.on('click', function (e) { e.preventDefault(); e.stopPropagation(); applyFormat(b); })
					.appendTo($group);
			});
		}
		buildButtons();
		$platSel.on('change', function () {
			try { localStorage.setItem(PLATFORM_KEY, this.value); } catch (e) {}
			buildButtons();
		});

		function wrapSelection(open, close, placeholder) {
			var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
			var sel = v.slice(s, e);
			var inner = sel.length ? sel : (placeholder || '');
			ta.value = v.slice(0, s) + open + inner + close + v.slice(e);
			var innerStart = s + open.length;
			ta.selectionStart = innerStart;
			ta.selectionEnd = innerStart + inner.length;
			ta.focus();
		}

		function applyFormat(b) {
			if (b.link) {
				var url = window.prompt('آدرس لینک (URL):', 'https://');
				url = (url || '').trim();
				if (url && url !== 'https://') {
					// Prepend scheme when the user typed a bare host.
					if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url) && !/^(mailto:|tel:)/i.test(url)) {
						url = 'https://' + url.replace(/^\/+/, '');
					}
					var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
					var sel = v.slice(s, e) || 'متن';
					ta.value = v.slice(0, s) + '[' + sel + '](' + url + ')' + v.slice(e);
					var ip = s + 1;
					ta.selectionStart = ip;
					ta.selectionEnd = ip + sel.length;
					ta.focus();
				}
			} else {
				wrapSelection(b.open, b.close, b.ph);
			}
		}
	}

	/* ── WooCommerce trigger visibility ────────────────────────────────── */
	function initWcTriggerVisibility() {
		function updateWcTriggers() {
			var pt = $('select[name="post_type"]').val();
			var hasProduct = pt === 'product';
			var hasOrder   = pt === 'shop_order';
			$('.payam-wc-triggers').toggle(hasProduct);
			$('.payam-order-triggers').toggle(hasOrder);
			$('.payam-non-order-triggers').toggle(!hasOrder);
		}
		$(document).on('change', 'select[name="post_type"]', updateWcTriggers);
		updateWcTriggers();
	}

	/* ── Queue Tab ─────────────────────────────────────────────────────── */
	function initQueueTab() {
		// Single item retry
		$(document).on('click', '.payam-retry-queue-item', function () {
			var $btn = $(this);
			var queueId = $btn.data('queue-id');
			$btn.prop('disabled', true).text(payam_text.retrying || '…');

			$.post(payam.ajaxurl, {
				action: 'payam_queue_retry_single',
				nonce: payam.nonce,
				queue_id: queueId
			}, function (res) {
				if (res.success) {
					$btn.closest('tr').find('.payam-queue-status').text('در صف');
					$btn.text(payam_text.retry || 'تلاش مجدد').prop('disabled', false);
				} else {
					$btn.text(payam_text.retry || 'تلاش مجدد').prop('disabled', false);
				}
			}).fail(function () {
				$btn.text(payam_text.retry || 'تلاش مجدد').prop('disabled', false);
			});
		});

		// Bulk retry exhausted
		$(document).on('click', '#payam-retry-exhausted-btn', function () {
			var $btn = $(this);
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_queue_retry_exhausted',
				nonce: payam.nonce
			}, function () {
				window.location.reload();
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		// Cancel single queued item
		$(document).on('click', '.payam-cancel-queue-item', function () {
			var $btn = $(this);
			if (! window.confirm('لغو این مورد از صف؟')) {
				return;
			}
			var queueId = $btn.data('queue-id');
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_queue_cancel_single',
				nonce: payam.nonce,
				queue_id: queueId
			}, function (res) {
				if (res.success) {
					var $row = $btn.closest('tr');
					$row.find('.payam-queue-status').text('لغو شده').removeClass('payam-status-pending').addClass('payam-status-inactive');
					$row.find('.payam-retry-queue-item, .payam-cancel-queue-item').remove();
					$row.css('opacity', 0.6);
				} else {
					$btn.prop('disabled', false);
					window.alert((res.data && res.data) || 'خطا');
				}
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		// Cancel all queued
		$(document).on('click', '#payam-cancel-all-queued-btn', function () {
			var $btn = $(this);
			if (! window.confirm('همه موارد در صف لغو شوند؟ (موارد در حال پردازش لغو نمی‌شوند)')) {
				return;
			}
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_queue_cancel_all',
				nonce: payam.nonce
			}, function () {
				window.location.reload();
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});
	}

	/* ── Logs Page: delete + retention ──────────────────────────────────── */
	function initLogsPage() {
		// Per-row delete
		$(document).on('click', '.payam-delete-log', function () {
			var $btn = $(this);
			if (! window.confirm('این گزارش حذف شود؟')) {
				return;
			}
			var logId = $btn.data('log-id');
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_delete_log',
				nonce: payam.nonce,
				log_id: logId
			}, function (res) {
				if (res.success) {
					$btn.closest('tr').fadeOut(200, function () { $(this).remove(); });
				} else {
					$btn.prop('disabled', false);
				}
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		// Clear all logs
		$(document).on('click', '#payam-clear-all-logs', function () {
			var $btn = $(this);
			if (! window.confirm('همه گزارش‌ها حذف شوند؟ این عمل قابل بازگشت نیست.')) {
				return;
			}
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_clear_logs',
				nonce: payam.nonce
			}, function () {
				window.location.reload();
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		// Filtered delete
		$(document).on('click', '.payam-delete-logs-filtered', function () {
			var $btn = $(this);
			var count = $btn.data('count');
			if (! window.confirm('حذف ' + count + ' گزارش مطابق فیلتر فعلی؟ این عمل قابل بازگشت نیست.')) {
				return;
			}
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_delete_logs_filtered',
				nonce: payam.nonce,
				status:   $btn.data('status')   || '',
				platform: $btn.data('platform') || '',
				trigger:  $btn.data('trigger')  || ''
			}, function () {
				window.location.reload();
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		// Save retention setting
		$(document).on('click', '#payam-save-log-settings', function () {
			var $btn = $(this);
			var max = parseInt($('#payam-log-max-rows').val(), 10);
			if (isNaN(max) || max < 0) { max = 0; }
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_save_log_settings',
				nonce: payam.nonce,
				max_rows: max
			}, function (res) {
				$btn.prop('disabled', false);
				if (res.success) {
					$('#payam-log-settings-msg').text('ذخیره شد ✓');
					setTimeout(function () { $('#payam-log-settings-msg').text(''); }, 2500);
				}
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});
	}

	/* ── Cron Page ─────────────────────────────────────────────────────── */
	function initCronPage() {
		if (! $('#payam-cron-url').length) {
			return;
		}

		function copyText(text, $btn) {
			navigator.clipboard.writeText(text).then(function () {
				var orig = $btn.html();
				$btn.html('<span class="dashicons dashicons-yes"></span> کپی شد');
				setTimeout(function () { $btn.html(orig); }, 2000);
			}).catch(function () {
				var $tmp = $('<textarea>').val(text).appendTo('body').select();
				document.execCommand('copy');
				$tmp.remove();
			});
		}

		$('#payam-copy-cron-url').on('click', function () {
			copyText($('#payam-cron-url').text(), $(this));
		});

		$('#payam-copy-cron-command').on('click', function () {
			copyText($('#payam-cron-command').text(), $(this));
		});

		$('#payam-copy-cron-php-command').on('click', function () {
			copyText($('#payam-cron-php-command').text(), $(this));
		});

		$('#payam-regenerate-cron-key').on('click', function () {
			var $btn = $(this);
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_regenerate_cron_key',
				nonce:  payam.nonce
			}, function (res) {
				if (res.success && res.data.url) {
					var url = res.data.url;
					var cmd = '*/2 * * * * curl -s "' + url + '" > /dev/null 2>&1';
					$('#payam-cron-url').text(url);
					$('#payam-cron-command').text(cmd);
					$('.payam-cron-tutorial-cmd code').each(function () {
						$(this).text('curl -s "' + url + '" > /dev/null 2>&1');
					});
					var $notice = $('#payam-regen-notice');
					$notice.text('کلید جدید ذخیره شد').show();
					setTimeout(function () { $notice.fadeOut(); }, 3000);
				}
				$btn.prop('disabled', false);
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		$('#payam-refresh-queue-stats').on('click', function () {
			var $btn = $(this);
			$btn.prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_queue_summary',
				nonce:  payam.nonce
			}, function (res) {
				if (res.success && res.data) {
					var d = res.data;
					$('#pqs-queued').text(d.summary.queued || 0);
					$('#pqs-processing').text(d.summary.processing || 0);
					$('#pqs-completed').text(d.summary.completed || 0);
					$('#pqs-exhausted').text(d.summary.exhausted || 0);
					$('#payam-last-run-time').text(d.last_run);
					$('#payam-last-run-count').text(d.last_count);
					if (typeof d.cron_active !== 'undefined') {
						var $badge = $('#payam-cron-status-badge');
						$badge
							.text(d.cron_active ? 'فعال' : 'غیرفعال')
							.removeClass('payam-cron-status-active payam-cron-status-inactive')
							.addClass(d.cron_active ? 'payam-cron-status-active' : 'payam-cron-status-inactive');
					}
				}
				$btn.prop('disabled', false);
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});
	}

	/* ── Bulk Jobs Tab ─────────────────────────────────────────────────── */
	function initBulkJobsTab() {
		if (! $('#payam-bulk-jobs-table').length) {
			return;
		}

		$(document).on('click', '#payam-cancel-all-bulk-jobs-btn', function () {
			if (! confirm('همه کارهای گروهی فعال و ارسال‌های در انتظارشان لغو شوند؟')) {
				return;
			}
			var $btn = $(this).prop('disabled', true);
			$.post(payam.ajaxurl, {
				action: 'payam_cancel_all_bulk_jobs',
				nonce:  payam.nonce
			}, function () {
				window.location.reload();
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		$(document).on('click', '.payam-cancel-bulk-job', function () {
			if (! confirm('این کار ارسال‌های در انتظار را لغو می‌کند. ادامه می‌دهید؟')) {
				return;
			}
			var $btn = $(this).prop('disabled', true);
			$.post(payam.ajaxurl, {
				action:  'payam_cancel_bulk_job',
				nonce:   payam.nonce,
				job_id:  $btn.data('job-id')
			}, function (res) {
				if (res.success) {
					window.location.reload();
				} else {
					$btn.prop('disabled', false);
				}
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});

		$(document).on('click', '.payam-retry-bulk-job-failed', function () {
			var $btn = $(this).prop('disabled', true);
			$.post(payam.ajaxurl, {
				action:  'payam_retry_bulk_job_failed',
				nonce:   payam.nonce,
				job_id:  $btn.data('job-id')
			}, function (res) {
				if (res.success) {
					window.location.reload();
				} else {
					$btn.prop('disabled', false);
				}
			}).fail(function () {
				$btn.prop('disabled', false);
			});
		});
	}

	// ── Debug page: Test Matrix Runner ──────────────────────────────────────────
	function initDebugRunner() {
		var $run = $('#payam-debug-run');
		if (! $run.length) { return; }

		var $status  = $('#payam-debug-status');
		var $report  = $('#payam-debug-report');
		var $cleanup = $('#payam-debug-cleanup');

		var platLabel = { telegram: 'تلگرام', bale: 'بله', rubika: 'روبیکا', eitaa: 'ایتا' };

		function selectedPlatforms() {
			var out = [];
			$('.payam-dbg-pf:checked').each(function () { out.push($(this).val()); });
			return out;
		}

		function renderReport(rows) {
			if (! rows || ! rows.length) { $report.html('<p>—</p>'); return; }
			var groups = {};
			rows.forEach(function (r) { (groups[r.platform] = groups[r.platform] || []).push(r); });

			var html = '';
			Object.keys(groups).forEach(function (pf) {
				html += '<h3 style="margin:14px 0 4px;font-size:14px;">' + (platLabel[pf] || pf) + '</h3>';
				html += '<table class="wp-list-table widefat striped" style="margin:0;">';
				html += '<thead><tr><th style="width:40px;">#</th><th>سناریو</th><th style="width:70px;">نتیجه</th><th style="width:70px;">HTTP</th><th style="width:60px;">تصویر</th><th>خطا</th></tr></thead><tbody>';
				groups[pf].forEach(function (r) {
					var ok = r.success;
					html += '<tr>';
					html += '<td>' + r.index + '</td>';
					html += '<td>' + escapeHtml(r.variant) + '</td>';
					html += '<td style="font-weight:700;color:' + (ok ? '#1e7e34' : '#c0392b') + ';">' + (ok ? '✓' : '✗') + '</td>';
					html += '<td>' + (r.http || '—') + '</td>';
					html += '<td>' + (r.images || 0) + '</td>';
					html += '<td style="font-size:12px;color:#a00;word-break:break-word;">' + (ok ? '' : escapeHtml((r.error || '').substring(0, 240))) + '</td>';
					html += '</tr>';
				});
				html += '</tbody></table>';
			});
			$report.html(html);
		}

		function escapeHtml(s) {
			return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
				return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
			});
		}

		$run.on('click', function () {
			var platforms = selectedPlatforms();
			if (! platforms.length) { $status.text('حداقل یک پلتفرم را انتخاب کنید.'); return; }
			if (! confirm('این کار پیام‌های واقعی به کانال‌های تستر ' + platforms.length + ' پلتفرم می‌فرستد. ادامه؟')) { return; }

			$run.prop('disabled', true);
			$cleanup.prop('disabled', true);
			$status.css('color', '#666').text('در حال اجرا… (ارسال واقعی به کانال‌های تستر، ممکن است چند دقیقه طول بکشد)');
			$report.empty();

			$.post(payam.ajaxurl, {
				action:    'payam_debug_run_matrix',
				nonce:     payam.nonce,
				platforms: platforms
			}, function (res) {
				if (res && res.success) {
					renderReport(res.data.rows);
					var n = res.data.rows ? res.data.rows.length : 0;
					$status.css('color', '#1e7e34').text(n + ' ارسال انجام شد. کانال‌ها را بررسی کنید. صفحه برای نمایش ردگیری‌ها بازخوانی می‌شود…');
					setTimeout(function () { window.location.reload(); }, 4000);
				} else {
					$status.css('color', '#c0392b').text('خطا: ' + (res && res.data ? res.data : 'نامشخص'));
				}
			}).fail(function (xhr) {
				$status.css('color', '#c0392b').text('درخواست ناموفق بود (' + (xhr.status || 0) + '). احتمالاً مهلت اجرا تمام شده؛ کانال‌ها و لاگ‌ها را بررسی کنید.');
			}).always(function () {
				$run.prop('disabled', false);
				$cleanup.prop('disabled', false);
			});
		});

		$cleanup.on('click', function () {
			$cleanup.prop('disabled', true);
			$status.css('color', '#666').text('در حال پاک‌سازی…');
			$.post(payam.ajaxurl, { action: 'payam_debug_cleanup_sample', nonce: payam.nonce }, function (res) {
				$status.css('color', '#1e7e34').text(res && res.success ? res.data : 'انجام شد.');
			}).always(function () { $cleanup.prop('disabled', false); });
		});
	}

}(jQuery));
