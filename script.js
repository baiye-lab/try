/* ==============================================
   广告投放日报 - 数据与逻辑
   设计系统: Stitch Ad Dashboard Pro
   ============================================== */

(function () {
    "use strict";

    // --- 阈值常量 ---
    var CTR_LOW  = 1.8;
    var CTR_MID  = 2.5;
    var CPC_HIGH = 2.0;
    var CPA_HIGH = 35;
    var CPC_LOW_INFO   = 1.8;
    var ROI_THRESHOLD  = 3;
    var REVENUE_MULTIPLIER = 3.52;

    // --- 模拟数据 ---
    var channels = [
        { name: "巨量引擎", imp: 520000, click: 14560, spend: 24800, conv: 892 },
        { name: "腾讯广告", imp: 380000, click: 9120,  spend: 18200, conv: 523 },
        { name: "快手",     imp: 245000, click: 3920,  spend: 9800,  conv: 245 },
        { name: "百度",     imp: 141500, click: 4245,  spend: 5620,  conv: 205 },
    ];

    // 计算衍生指标 + 汇总
    var totalImp = 0, totalClick = 0, totalSpend = 0, totalConv = 0;
    channels.forEach(function (ch) {
        ch.ctr = ch.click / ch.imp * 100;
        ch.cpc = ch.spend / ch.click;
        ch.cpa = ch.spend / ch.conv;
        totalImp   += ch.imp;
        totalClick += ch.click;
        totalSpend += ch.spend;
        totalConv  += ch.conv;
    });

    var totalCTR     = totalClick / totalImp * 100;
    var totalCPC     = totalSpend / totalClick;
    var totalCPA     = totalSpend / totalConv;
    var totalRevenue = totalSpend * REVENUE_MULTIPLIER;
    var totalROI     = totalRevenue / totalSpend;

    // 核心指标卡片数据
    var metrics = [
        { label: "曝光量",   value: totalImp,     format: "number",  change: +5.2,  good: "up"      },
        { label: "点击量",   value: totalClick,   format: "number",  change: +3.8,  good: "up"      },
        { label: "点击率",   value: totalCTR,     format: "percent", change: -0.3,  good: "up"      },
        { label: "花费",     value: totalSpend,   format: "money",   change: +2.1,  good: "neutral" },
        { label: "CPC",      value: totalCPC,     format: "money2",  change: -1.5,  good: "down"    },
        { label: "转化数",   value: totalConv,    format: "number",  change: +8.7,  good: "up"      },
        { label: "转化成本", value: totalCPA,     format: "money2",  change: -5.2,  good: "down"    },
        { label: "ROI",      value: totalROI,     format: "decimal", change: +0.15, good: "up"      },
        { label: "收入",     value: totalRevenue, format: "money",   change: +12.3, good: "up"      },
    ];

    // --- 工具函数 ---
    function formatNumber(n) {
        return n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
    }

    function formatMoney(n, decimals) {
        if (decimals === 0) {
            return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
        }
        return "¥" + n.toFixed(decimals);
    }

    function formatPercent(n) {
        return n.toFixed(2) + "%";
    }

    function pad(n) {
        return n < 10 ? "0" + n : String(n);
    }

    function formatValue(value, format) {
        switch (format) {
            case "number":  return formatNumber(value);
            case "money":   return formatMoney(value, 0);
            case "money2":  return formatMoney(value, 2);
            case "percent": return formatPercent(value);
            case "decimal": return value.toFixed(2);
            default:        return String(value);
        }
    }

    function getChangeDisplay(change, good) {
        if (change === 0) {
            return { cls: "neutral", arrow: "→", text: "持平" };
        }
        var isUp = change > 0;
        var arrow = isUp ? "▲" : "▼";
        var text = arrow + " " + Math.abs(change).toFixed(1) + "%";

        if (good === "neutral") {
            return { cls: "neutral", arrow: arrow, text: text };
        }
        var positive = (good === "up" && isUp) || (good === "down" && !isUp);
        return { cls: positive ? "up" : "down", arrow: arrow, text: text };
    }

    // --- 渲染核心指标卡片 ---
    function renderMetrics() {
        var grid = document.getElementById("metricsGrid");
        if (!grid) { return; }
        var html = "";

        metrics.forEach(function (m, i) {
            var d = getChangeDisplay(m.change, m.good);
            html +=
                '<div class="metric-card" style="--i:' + i + '">' +
                    '<div class="metric-card-label">' + m.label + '</div>' +
                    '<div class="metric-card-value">' + formatValue(m.value, m.format) + '</div>' +
                    '<div class="metric-card-change ' + d.cls + '">' +
                        d.text +
                        ' <span class="metric-card-change-label">较昨日</span>' +
                    '</div>' +
                '</div>';
        });

        grid.innerHTML = html;
    }

    // --- 渲染渠道数据表 ---
    function renderTable() {
        var thead = document.querySelector("#channelTable thead");
        var tbody = document.querySelector("#channelTable tbody");
        if (!thead || !tbody) { return; }

        var columns = [
            { key: "name", label: "渠道",        format: "text"    },
            { key: "imp",  label: "曝光量",       format: "number"  },
            { key: "click",label: "点击量",       format: "number"  },
            { key: "ctr",  label: "点击率(CTR)",  format: "percent" },
            { key: "spend",label: "花费",         format: "money"   },
            { key: "cpc",  label: "CPC",          format: "money2"  },
            { key: "conv", label: "转化数",       format: "number"  },
            { key: "cpa",  label: "转化成本",     format: "money2"  },
        ];

        // thead
        thead.innerHTML = "<tr>" +
            columns.map(function (col) {
                return "<th>" + col.label + "</th>";
            }).join("") +
            "</tr>";

        // tbody - 各渠道行
        var bodyHtml = "";
        var channelColors = ["#adc6ff", "#ddb7ff", "#ffb786", "#4d8eff"];
        var channelIcons = ["●", "◆", "▲", "■"];

        channels.forEach(function (ch, idx) {
            bodyHtml += "<tr>";
            columns.forEach(function (col) {
                var val = ch[col.key];
                var extraClass = "";

                if (col.key === "ctr") {
                    if (val < CTR_LOW)      { extraClass = " ctr-low"; }
                    else if (val < CTR_MID) { extraClass = " ctr-mid"; }
                    else                    { extraClass = " ctr-high"; }
                }

                if (col.format === "text") {
                    bodyHtml += '<td><span class="channel-dot" style="color:' +
                        channelColors[idx] + '">' + channelIcons[idx] + '</span> ' +
                        val + '</td>';
                } else {
                    bodyHtml += '<td class="' + extraClass + '">' +
                        formatValue(val, col.format) + '</td>';
                }
            });
            bodyHtml += "</tr>";
        });

        // 合计行
        var totals = {
            name: "合计",
            imp: totalImp, click: totalClick, ctr: totalCTR,
            spend: totalSpend, cpc: totalCPC, conv: totalConv, cpa: totalCPA,
        };

        bodyHtml += '<tr class="total-row">';
        columns.forEach(function (col) {
            var val = totals[col.key];
            bodyHtml += col.format === "text"
                ? "<td>" + val + "</td>"
                : "<td>" + formatValue(val, col.format) + "</td>";
        });
        bodyHtml += "</tr>";

        tbody.innerHTML = bodyHtml;
    }

    // --- 生成优化建议 ---
    function generateSuggestions() {
        var lowestCTR  = channels[0];
        var highestCPC = channels[0];
        var highestCPA = channels[0];
        var bestChannel = channels[0];
        var bestScore   = bestChannel.ctr / bestChannel.cpa;

        channels.forEach(function (ch) {
            if (ch.ctr < lowestCTR.ctr)   { lowestCTR  = ch; }
            if (ch.cpc > highestCPC.cpc)  { highestCPC = ch; }
            if (ch.cpa > highestCPA.cpa)  { highestCPA = ch; }
            var score = ch.ctr / ch.cpa;
            if (score > bestScore)        { bestScore = score; bestChannel = ch; }
        });

        var suggestions = [];

        // 规则1: 低CTR警告
        if (lowestCTR.ctr < CTR_LOW) {
            suggestions.push({
                type: "warning", icon: "⚠️",
                title: lowestCTR.name + " 点击率偏低（" + lowestCTR.ctr.toFixed(2) + "%），建议优化创意素材",
                detail: "当前点击率低于 " + CTR_LOW + "% 基准线。建议：1) 更换广告创意图片/视频前3秒内容；2) 优化标题文案，突出核心卖点；3) A/B测试不同定向人群。",
            });
        }

        // 规则2: 高CPC警告
        if (highestCPC.cpc > CPC_HIGH) {
            suggestions.push({
                type: "critical", icon: "\u{1F534}",
                title: highestCPC.name + " CPC 偏高（" + formatMoney(highestCPC.cpc, 2) + "），建议调整出价策略",
                detail: "CPC 超过 " + formatMoney(CPC_HIGH, 2) + "，可能原因：竞争激烈或人群过窄。建议：1) 适当降低出价 5%-10%；2) 扩展相似人群定向；3) 避开高峰竞价时段（20:00-22:00）。",
            });
        }

        // 规则3: 高转化成本警告
        if (highestCPA.cpa > CPA_HIGH) {
            suggestions.push({
                type: "warning", icon: "⚠️",
                title: highestCPA.name + " 转化成本偏高（" + formatMoney(highestCPA.cpa, 2) + "），建议优化转化链路",
                detail: "转化成本超过 " + formatMoney(CPA_HIGH, 2) + " 目标线。建议：1) 检查落地页加载速度与移动端适配；2) 简化转化表单流程；3) 增加落地页信任元素（评价、案例）。",
            });
        }

        // 规则4: 表现优异建议加预算
        suggestions.push({
            type: "success", icon: "✅",
            title: bestChannel.name + " 综合表现最优，可适当提高日预算",
            detail: "该渠道 CTR " + bestChannel.ctr.toFixed(2) + "% / 转化成本 " + formatMoney(bestChannel.cpa, 2) + "，效率领先。建议：1) 日预算提高 20%-30%；2) 复制高效素材到其他渠道测试；3) 拓展该渠道的相似人群包。",
        });

        // 规则5: 低成本渠道识别
        var lowCPCChannels = channels.filter(function (ch) {
            return ch.cpc < CPC_LOW_INFO && ch.name !== bestChannel.name;
        });
        lowCPCChannels.slice(0, 2).forEach(function (ch) {
            suggestions.push({
                type: "info", icon: "\u{1F4A1}",
                title: ch.name + " CPC 较低（" + formatMoney(ch.cpc, 2) + "），流量成本优势明显",
                detail: ch.name + "流量意图明确，CPC 成本可控。建议：1) 扩展高意向关键词/兴趣标签；2) 增加再营销投放；3) 尝试多广告位组合投放。",
            });
        });

        // 规则6: 整体总结
        var isGoodROI = totalROI >= ROI_THRESHOLD;
        var roiMsg = isGoodROI
            ? "ROI 达到 " + totalROI.toFixed(2) + "，整体投放效果良好，各渠道表现均衡。继续保持现有策略并关注明日数据波动。"
            : "ROI 为 " + totalROI.toFixed(2) + "，有优化空间，建议重点调整高成本渠道。";
        suggestions.push({
            type: isGoodROI ? "success" : "warning",
            icon: isGoodROI ? "✅" : "⚠️",
            title: "今日投放总结",
            detail: "总花费 " + formatMoney(totalSpend, 0) + "，带来 " + formatNumber(totalConv) + " 次转化，" + roiMsg,
        });

        return suggestions;
    }

    function renderSuggestions() {
        var list = document.getElementById("suggestionsList");
        if (!list) { return; }
        var suggestions = generateSuggestions();
        var html = "";

        suggestions.forEach(function (s, i) {
            html +=
                '<div class="suggestion-card ' + s.type + '" style="--i:' + i + '">' +
                    '<div class="suggestion-icon">' + s.icon + '</div>' +
                    '<div class="suggestion-content">' +
                        '<div class="suggestion-title">' + s.title + '</div>' +
                        '<div class="suggestion-detail">' + s.detail + '</div>' +
                    '</div>' +
                '</div>';
        });

        list.innerHTML = html;
    }

    // --- 页头日期 ---
    function renderHeaderDate() {
        var now = new Date();
        var weekdays = ["日", "一", "二", "三", "四", "五", "六"];
        var y = now.getFullYear();
        var M = now.getMonth() + 1;
        var d = now.getDate();
        var w = weekdays[now.getDay()];

        var dateEl = document.getElementById("headerDate");
        if (dateEl) {
            dateEl.textContent = y + "年" + M + "月" + d + "日 星期" + w;
        }

        var timeEl = document.getElementById("updateTime");
        if (timeEl) {
            timeEl.textContent = y + "-" + pad(M) + "-" + pad(d) + " 08:00";
        }
    }

    // --- 卡片微交互 ---
    function bindInteractions() {
        document.querySelectorAll(".metric-card").forEach(function (card) {
            card.addEventListener("mousedown", function () {
                card.style.transform = "translateY(-2px) scale(0.98)";
            });
            card.addEventListener("mouseup", function () {
                card.style.transform = "translateY(-4px)";
            });
            card.addEventListener("mouseleave", function () {
                card.style.transform = "";
            });
        });
    }

    // --- 启动 ---
    function init() {
        renderHeaderDate();
        renderMetrics();
        renderTable();
        renderSuggestions();
        bindInteractions();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
