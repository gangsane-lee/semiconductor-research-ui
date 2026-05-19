<template>
  <div class="app" @click="handleBackdropClick">
    <!-- Animated grid background -->
    <div class="grid-bg"></div>
    <div class="scanline"></div>

    <!-- Header -->
    <header class="header">
      <div class="header-content">
        <div class="logo-area">
          <div class="logo-icon">
            <svg viewBox="0 0 40 40" width="40" height="40">
              <polygon points="20,2 38,12 38,28 20,38 2,28 2,12" fill="none" stroke="var(--cyan)" stroke-width="2"/>
              <polygon points="20,8 32,14 32,26 20,32 8,26 8,14" fill="none" stroke="var(--cyan)" stroke-width="1" opacity="0.5"/>
              <circle cx="20" cy="20" r="4" fill="var(--cyan)"/>
            </svg>
          </div>
          <div>
            <h1 class="title">RESEARCH NEXUS</h1>
            <p class="subtitle">Semiconductor Paper Database</p>
          </div>
        </div>
        <div class="stats-bar">
          <div class="stat">
            <span class="stat-value">{{ totalCount.toLocaleString() }}</span>
            <span class="stat-label">TOTAL</span>
          </div>
          <div class="stat">
            <span class="stat-value">{{ papers.length }}</span>
            <span class="stat-label">LOADED</span>
          </div>
          <div class="stat">
            <span class="stat-value">{{ keywords.length }}</span>
            <span class="stat-label">KEYWORDS</span>
          </div>
        </div>
      </div>
    </header>

    <!-- DxToolbar: Search & Filters -->
    <section class="controls">
      <div class="toolbar-row">
        <DxTextBox
          v-model:value="searchInput"
          placeholder="Search papers by title, author, abstract, keyword..."
          mode="search"
          :show-clear-button="true"
          styling-mode="filled"
          class="search-textbox"
          @enter-key="doSearch"
          @value-changed="onSearchChanged"
        >
          <DxTextBoxButton
            name="search"
            location="before"
            :options="{ icon: 'search', type: 'default', onClick: doSearch }"
          />
        </DxTextBox>
      </div>

      <div class="filter-row">
        <DxTagBox
          v-model:value="selectedSites"
          :items="sites"
          placeholder="Filter by Source..."
          :show-clear-button="true"
          :search-enabled="true"
          styling-mode="filled"
          class="filter-tagbox"
          @value-changed="reload"
        />
        <DxTagBox
          v-model:value="selectedKeywords"
          :items="keywordNames"
          placeholder="Filter by Keywords..."
          :show-clear-button="true"
          :search-enabled="true"
          :max-displayed-tags="5"
          :show-multi-tag-only="false"
          styling-mode="filled"
          class="filter-tagbox"
          @value-changed="reload"
        />
        <DxSelectBox
          v-model:value="sortBy"
          :items="sortOptions"
          display-expr="label"
          value-expr="key"
          styling-mode="filled"
          class="sort-select"
          @value-changed="reload"
        />
      </div>

      <div class="filter-row-2">
        <DxDateBox
          v-model:value="dateFrom"
          type="date"
          display-format="yyyy-MM-dd"
          placeholder="발행일 시작..."
          styling-mode="filled"
          :show-clear-button="true"
          class="date-filter"
          @value-changed="reload"
        />
        <span class="date-sep">~</span>
        <DxDateBox
          v-model:value="dateTo"
          type="date"
          display-format="yyyy-MM-dd"
          placeholder="발행일 종료..."
          styling-mode="filled"
          :show-clear-button="true"
          class="date-filter"
          @value-changed="reload"
        />
        <div class="citation-filter">
          <span class="filter-label">최소 인용수: {{ minCitations }}</span>
          <DxSlider
            v-model:value="minCitations"
            :min="0"
            :max="500"
            :step="10"
            class="citation-slider"
            @value-changed="reload"
          />
        </div>
        <button
          v-if="dateFrom || dateTo || minCitations > 0"
          class="clear-filter-btn"
          @click="clearAdvancedFilters"
        >✕ 초기화</button>
      </div>
    </section>

    <!-- DxTabPanel: View switching -->
    <DxTabPanel
      :selected-index="activeTab"
      :animation-enabled="true"
      :swipe-enabled="false"
      :loop="false"
      class="main-tabs"
      @selection-changed="onTabChanged"
    >
      <!-- Tab 1: Card View -->
      <DxTabItem title="CARDS" icon="image">
        <template #default>
          <div class="tab-content">
            <DxLoadPanel
              :visible="loading && papers.length === 0"
              :show-indicator="true"
              :show-pane="true"
              :shading="true"
              shading-color="rgba(10,14,26,0.8)"
              message="Loading papers..."
              container=".tab-content"
            />

            <main class="paper-grid">
              <TransitionGroup name="card" tag="div" class="grid-container">
                <article
                  v-for="paper in papers"
                  :key="paper.seq"
                  class="paper-card"
                  @click="openDetail(paper)"
                >
                  <div class="card-inner">
                    <div class="card-glow"></div>
                    <div class="card-top">
                      <span class="card-category">{{ paper.site_name }}</span>
                      <span class="card-date">{{ formatDate(paper.loaded_at) }}</span>
                    </div>
                    <h3 class="card-title">{{ paper.title }}</h3>
                    <p class="card-authors">{{ paper.authors || 'Unknown' }}</p>
                    <p class="card-abstract">{{ truncate(paper.abstract || '', 120) }}</p>
                    <div class="card-tags" v-if="paper.keyword">
                      <span class="card-tag" @click.stop="addKeywordFilter(paper.keyword)">
                        #{{ paper.keyword }}
                      </span>
                    </div>
                    <div class="card-footer">
                      <span class="card-source">{{ paper.journal || '-' }}</span>
                      <span class="card-pub">{{ formatShortDate(paper.published_date) }}</span>
                    </div>
                  </div>
                </article>
              </TransitionGroup>

              <div v-if="!loading && papers.length === 0" class="no-results">
                <svg viewBox="0 0 80 80" width="80" height="80">
                  <circle cx="40" cy="40" r="35" fill="none" stroke="var(--cyan)" stroke-width="1" opacity="0.3"/>
                  <line x1="25" y1="25" x2="55" y2="55" stroke="var(--cyan)" stroke-width="2" opacity="0.5"/>
                  <line x1="55" y1="25" x2="25" y2="55" stroke="var(--cyan)" stroke-width="2" opacity="0.5"/>
                </svg>
                <p>No papers match your criteria</p>
              </div>

              <div v-if="hasMore" class="load-more-area" ref="sentinel">
                <button v-if="!loading" class="load-more-btn" @click="loadMore">
                  Load More ({{ papers.length }} / {{ totalCount }})
                </button>
                <div v-else class="loading-spinner small"></div>
              </div>
            </main>
          </div>
        </template>
      </DxTabItem>

      <!-- Tab 2: DataGrid View -->
      <DxTabItem title="TABLE" icon="detailslayout">
        <template #default>
          <div class="tab-content table-tab">
            <DxDataGrid
              :data-source="gridDataSource"
              :remote-operations="true"
              :show-borders="true"
              :show-row-lines="true"
              :show-column-lines="false"
              :allow-column-reordering="true"
              :allow-column-resizing="true"
              column-resizing-mode="widget"
              :row-alternation-enabled="true"
              :hover-state-enabled="true"
              :word-wrap-enabled="true"
              :focused-row-enabled="true"
              class="paper-datagrid"
              @row-click="onGridRowClick"
              @exporting="onExporting"
            >
              <DxSearchPanel :visible="true" :width="300" placeholder="Search in table..." />
              <DxFilterRow :visible="true" />
              <DxHeaderFilter :visible="true">
                <DxDataGridHeaderFilterSearch :enabled="true" />
              </DxHeaderFilter>
              <DxGroupPanel :visible="true" empty-panel-text="Drag a column here to group" />
              <DxGrouping :auto-expand-all="false" />
              <DxColumnChooser :enabled="true" mode="dragAndDrop" />
              <DxExport :enabled="true" :allow-export-selected-data="true" />
              <DxSelection mode="multiple" show-check-boxes-mode="onClick" />
              <DxPaging :page-size="50" />
              <DxPager
                :visible="true"
                :show-page-size-selector="true"
                :allowed-page-sizes="[25, 50, 100, 200]"
                :show-info="true"
                :show-navigation-buttons="true"
                display-mode="full"
              />
              <DxSorting mode="multiple" />
              <DxScrolling mode="standard" />

              <DxColumn data-field="seq" caption="#" :width="70" :allow-grouping="false" alignment="center" />
              <DxColumn data-field="title" caption="Title" :min-width="260" cell-template="titleTemplate" />
              <DxColumn data-field="authors" caption="Authors" :width="180" />
              <DxColumn data-field="site_name" caption="Source" :width="120" :allow-header-filtering="true" />
              <DxColumn data-field="journal" caption="Journal" :width="160" :allow-header-filtering="true" />
              <DxColumn data-field="keyword" caption="Keyword" :width="130" cell-template="keywordTemplate" />
              <DxColumn data-field="paper_number" caption="Paper No." :width="100" alignment="center" />
              <DxColumn data-field="doi" caption="DOI" :width="160" cell-template="doiTemplate" />
              <DxColumn data-field="citation_count" caption="Citations" :width="90" alignment="right" data-type="number" />
              <DxColumn data-field="published_date" caption="Published" :width="110" data-type="date" format="yyyy-MM-dd" />
              <DxColumn data-field="extracted_at" caption="Crawled" :width="140" data-type="datetime" format="yyyy-MM-dd HH:mm" :visible="false" />
              <DxColumn data-field="loaded_at" caption="Indexed" :width="140" data-type="datetime" format="yyyy-MM-dd HH:mm" sort-order="desc" :sort-index="0" />

              <DxMasterDetail :enabled="true" template="masterDetailTemplate" />

              <DxSummary>
                <DxTotalItem column="seq" summary-type="count" display-format="Total: {0} papers" />
              </DxSummary>

              <template #titleTemplate="{ data }">
                <div class="grid-title-cell">
                  <span class="grid-title">{{ data.value }}</span>
                  <span v-if="data.data.abstract" class="grid-abstract-hint">{{ truncate(data.data.abstract, 80) }}</span>
                </div>
              </template>

              <template #keywordTemplate="{ data }">
                <span v-if="data.value" class="grid-keyword-badge" @click.stop="addKeywordFilter(data.value)">
                  #{{ data.value }}
                </span>
                <span v-else class="grid-no-data">-</span>
              </template>

              <template #doiTemplate="{ data }">
                <a v-if="data.value" :href="`https://doi.org/${data.value}`" target="_blank" rel="noopener" class="grid-doi-link" @click.stop>
                  {{ data.value }}
                </a>
                <span v-else class="grid-no-data">-</span>
              </template>

              <template #masterDetailTemplate="{ data }">
                <div class="master-detail-content">
                  <div class="md-section" v-if="data.data.abstract">
                    <h4 class="md-label">ABSTRACT</h4>
                    <p class="md-text">{{ data.data.abstract }}</p>
                  </div>
                  <div class="md-meta-grid">
                    <div class="md-meta-item" v-if="data.data.doi">
                      <span class="md-meta-label">DOI</span>
                      <span class="md-meta-value">{{ data.data.doi }}</span>
                    </div>
                    <div class="md-meta-item" v-if="data.data.citation_count != null">
                      <span class="md-meta-label">Citations</span>
                      <span class="md-meta-value">{{ data.data.citation_count }}</span>
                    </div>
                    <div class="md-meta-item" v-if="data.data.url">
                      <span class="md-meta-label">Link</span>
                      <a :href="data.data.url" target="_blank" rel="noopener" class="md-link">Open Original Paper</a>
                    </div>
                  </div>
                </div>
              </template>
            </DxDataGrid>
          </div>
        </template>
      </DxTabItem>

      <!-- Tab 3: Analytics Dashboard -->
      <DxTabItem title="ANALYTICS" icon="chart">
        <template #default>
          <div class="tab-content analytics-tab">
            <div class="analytics-grid">
              <!-- Papers by Site (Pie Chart) -->
              <div class="analytics-card">
                <h3 class="analytics-card-title">
                  <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--cyan)" stroke-width="2"/><path d="M12 2a10 10 0 0 1 10 10H12V2z" fill="var(--cyan)" opacity="0.3"/></svg>
                  Papers by Source
                </h3>
                <DxPieChart
                  :data-source="siteChartData"
                  palette="Bright"
                  :size="{ height: 350 }"
                  type="doughnut"
                  inner-radius="0.6"
                  title=""
                  center-template="centerTemplate"
                >
                  <DxPieSeries argument-field="site" value-field="count">
                    <DxPieLabel :visible="true" :customize-text="pieLabel" position="columns">
                      <DxPieConnector :visible="true" :width="1" />
                    </DxPieLabel>
                  </DxPieSeries>
                  <DxPieTooltip :enabled="true" :customize-tooltip="pieTooltip" />
                  <DxPieLegend
                    :visible="true"
                    orientation="horizontal"
                    horizontal-alignment="center"
                    vertical-alignment="bottom"
                    :column-count="3"
                    item-text-position="right"
                  />
                  <template #centerTemplate>
                    <svg>
                      <text text-anchor="middle" x="0" y="-5" style="font-size:22px; font-weight:700; fill:#00e5ff;">{{ totalCount }}</text>
                      <text text-anchor="middle" x="0" y="18" style="font-size:11px; fill:#8892a4; letter-spacing:2px;">TOTAL</text>
                    </svg>
                  </template>
                </DxPieChart>
              </div>

              <!-- Top Keywords (Bar Chart) -->
              <div class="analytics-card">
                <h3 class="analytics-card-title">
                  <svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="12" width="4" height="9" fill="var(--purple)" opacity="0.6" rx="1"/><rect x="10" y="7" width="4" height="14" fill="var(--purple)" opacity="0.8" rx="1"/><rect x="17" y="3" width="4" height="18" fill="var(--purple)" rx="1"/></svg>
                  Top Keywords
                </h3>
                <DxChart
                  :data-source="topKeywordsData"
                  :rotate="true"
                  :size="{ height: 350 }"
                  title=""
                >
                  <DxChartSeries
                    argument-field="keyword"
                    value-field="cnt"
                    type="bar"
                    color="#b388ff"
                    bar-width="0.6"
                  >
                    <DxChartLabel :visible="true" position="outside" />
                  </DxChartSeries>
                  <DxArgumentAxis>
                    <DxChartLabel :word-wrap="true" />
                  </DxArgumentAxis>
                  <DxValueAxis>
                    <DxValueAxisTitle text="Number of Papers" />
                  </DxValueAxis>
                  <DxChartTooltip :enabled="true" :customize-tooltip="barTooltip" />
                  <DxChartLegend :visible="false" />
                </DxChart>
              </div>

              <!-- Monthly Trend (Area Chart) -->
              <div class="analytics-card wide">
                <h3 class="analytics-card-title">
                  <svg viewBox="0 0 24 24" width="20" height="20"><polyline points="4,18 8,12 12,15 16,8 20,4" fill="none" stroke="var(--cyan)" stroke-width="2"/><circle cx="8" cy="12" r="2" fill="var(--cyan)"/><circle cx="16" cy="8" r="2" fill="var(--cyan)"/></svg>
                  Paper Indexing Trend (Monthly)
                </h3>
                <DxChart
                  :data-source="monthlyTrendData"
                  :size="{ height: 300 }"
                  title=""
                >
                  <DxChartSeries
                    argument-field="month"
                    value-field="count"
                    type="area"
                    color="#00e5ff"
                    :opacity="0.4"
                  >
                    <DxChartSeriesPoint :visible="true" :size="8" />
                  </DxChartSeries>
                  <DxArgumentAxis />
                  <DxValueAxis>
                    <DxValueAxisTitle text="Papers Indexed" />
                  </DxValueAxis>
                  <DxChartTooltip :enabled="true" :customize-tooltip="trendTooltip" />
                  <DxChartLegend :visible="false" />
                </DxChart>
              </div>

              <!-- Keyword Cloud Card -->
              <div class="analytics-card wide">
                <h3 class="analytics-card-title">
                  <svg viewBox="0 0 24 24" width="20" height="20"><text x="2" y="14" font-size="12" fill="var(--magenta)">#</text><text x="12" y="10" font-size="8" fill="var(--cyan)">#</text><text x="16" y="18" font-size="10" fill="var(--purple)">#</text></svg>
                  Keyword Cloud
                </h3>
                <div class="keyword-cloud">
                  <span
                    v-for="kw in keywords"
                    :key="kw.keyword"
                    class="cloud-tag"
                    :style="getCloudStyle(kw.cnt)"
                    @click="addKeywordFilter(kw.keyword)"
                  >
                    {{ kw.keyword }}
                    <sup>{{ kw.cnt }}</sup>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </DxTabItem>

      <!-- Tab 4: 분석 의뢰 -->
      <DxTabItem title="분석 의뢰" icon="comment">
        <template #default>
          <div class="tab-content req-tab">
            <!-- 툴바 -->
            <div class="req-toolbar">
              <DxSelectBox
                v-model:value="reqStatusFilter"
                :items="reqStatusOptions"
                display-expr="label"
                value-expr="key"
                styling-mode="filled"
                class="req-status-filter"
                @value-changed="loadRequests"
              />
              <button class="req-new-btn" @click="openNewRequestForm">+ 새 의뢰</button>
            </div>

            <!-- 의뢰 목록 DataGrid -->
            <DxDataGrid
              :data-source="requests"
              :show-borders="true"
              :show-row-lines="true"
              :show-column-lines="false"
              :row-alternation-enabled="true"
              :hover-state-enabled="true"
              :allow-column-resizing="true"
              column-resizing-mode="widget"
              class="req-datagrid"
              @row-click="onRequestRowClick"
            >
              <DxPaging :page-size="20" />
              <DxPager :visible="true" :show-page-size-selector="true" :allowed-page-sizes="[20, 50]" :show-info="true" />
              <DxColumn data-field="request_id" caption="#" :width="60" alignment="center" />
              <DxColumn data-field="title" caption="의뢰 제목" :min-width="200" />
              <DxColumn data-field="requester" caption="의뢰자" :width="100" />
              <DxColumn data-field="equipment" caption="설비" :width="110" />
              <DxColumn data-field="method" caption="분석법" :width="160" />
              <DxColumn data-field="status" caption="상태" :width="110" cell-template="statusTemplate" />
              <DxColumn data-field="priority" caption="우선순위" :width="90" cell-template="priorityTemplate" alignment="center" />
              <DxColumn data-field="due_date" caption="기한" :width="110" data-type="date" format="yyyy-MM-dd" />
              <DxColumn data-field="created_at" caption="등록일" :width="130" data-type="datetime" format="yyyy-MM-dd HH:mm" />

              <template #statusTemplate="{ data }">
                <span :class="`req-status-badge req-status-${(data.value || '').toLowerCase()}`">
                  {{ { PENDING: '대기', IN_PROGRESS: '진행중', DONE: '완료' }[data.value] || data.value }}
                </span>
              </template>
              <template #priorityTemplate="{ data }">
                <span :class="`req-priority-${data.value}`">{{ { 1: '긴급', 2: '보통', 3: '여유' }[data.value] || '-' }}</span>
              </template>
            </DxDataGrid>
          </div>
        </template>
      </DxTabItem>

      <!-- Tab 5: DASHBOARD -->
      <DxTabItem title="DASHBOARD" icon="chart">
        <template #default>
          <div class="tab-content dashboard-tab">
            <!-- 논문 KPI 카드 -->
            <div class="kpi-section-title">논문 데이터베이스</div>
            <div class="kpi-row">
              <div class="kpi-card">
                <span class="kpi-value">{{ statsData?.total_papers?.toLocaleString() ?? '—' }}</span>
                <span class="kpi-label">총 논문 수</span>
              </div>
              <div class="kpi-card kpi-highlight">
                <span class="kpi-value">{{ statsData?.new_this_week ?? '—' }}</span>
                <span class="kpi-label">이번 주 신규</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-value">{{ statsData?.total_sites ?? '—' }}</span>
                <span class="kpi-label">수집 소스</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-value">{{ statsData?.total_keywords ?? '—' }}</span>
                <span class="kpi-label">키워드 종류</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-value">{{ statsData?.avg_citations != null ? Number(statsData.avg_citations).toFixed(1) : '—' }}</span>
                <span class="kpi-label">평균 인용수</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-value">{{ formatShortDate(statsData?.last_crawled_at) }}</span>
                <span class="kpi-label">마지막 수집일</span>
              </div>
            </div>

            <!-- 의뢰 현황 KPI -->
            <div class="kpi-section-title">분석 의뢰 현황</div>
            <div class="kpi-row">
              <div class="kpi-card kpi-pending">
                <span class="kpi-value">{{ requests.filter(r => r.status === 'PENDING').length }}</span>
                <span class="kpi-label">대기</span>
              </div>
              <div class="kpi-card kpi-inprogress">
                <span class="kpi-value">{{ requests.filter(r => r.status === 'IN_PROGRESS').length }}</span>
                <span class="kpi-label">진행 중</span>
              </div>
              <div class="kpi-card kpi-done">
                <span class="kpi-value">{{ requests.filter(r => r.status === 'DONE').length }}</span>
                <span class="kpi-label">완료</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-value">{{ requests.length }}</span>
                <span class="kpi-label">전체 의뢰</span>
              </div>
            </div>

            <!-- 차트 영역 -->
            <div class="dashboard-charts">
              <div class="dashboard-chart-box">
                <h4 class="chart-title">소스별 논문 분포</h4>
                <DxPieChart
                  :data-source="siteChartData"
                  :size="{ height: 280 }"
                  palette="Soft Pastel"
                >
                  <DxPieSeries argument-field="site" value-field="count" type="donut">
                    <DxPieLabel :visible="true" :customize-text="(e) => `${e.argumentText}: ${e.value}`">
                      <DxPieConnector :visible="true" />
                    </DxPieLabel>
                  </DxPieSeries>
                  <DxPieTooltip :enabled="true" />
                  <DxPieLegend horizontal-alignment="center" vertical-alignment="bottom" />
                </DxPieChart>
              </div>
              <div class="dashboard-chart-box">
                <h4 class="chart-title">월별 수집 추세</h4>
                <DxChart :data-source="monthlyTrendData" :size="{ height: 280 }">
                  <DxChartSeries argument-field="month" value-field="count" type="area" color="var(--cyan)" name="논문 수">
                    <DxChartSeriesPoint :visible="false" />
                  </DxChartSeries>
                  <DxArgumentAxis>
                    <DxChartLabel :rotate-angle="-30" display-mode="rotate" />
                  </DxArgumentAxis>
                  <DxValueAxis>
                    <DxValueAxisTitle text="수집 건수" />
                  </DxValueAxis>
                  <DxChartTooltip :enabled="true" />
                  <DxChartLegend :visible="false" />
                </DxChart>
              </div>
            </div>
          </div>
        </template>
      </DxTabItem>
    </DxTabPanel>

    <!-- 의뢰 상세 패널 -->
    <Transition name="detail">
      <div v-if="selectedRequest" class="detail-overlay" @click="selectedRequest = null">
        <div class="detail-panel" @click.stop>
          <div class="detail-header">
            <button class="detail-close" @click="selectedRequest = null">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" stroke-width="2"/>
                <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2"/>
              </svg>
            </button>
            <span class="detail-category">{{ selectedRequest.equipment }} · {{ selectedRequest.method }}</span>
          </div>
          <div class="detail-body">
            <h2 class="detail-title">{{ selectedRequest.title }}</h2>
            <div class="detail-meta">
              <div class="meta-item">
                <span class="meta-label">의뢰자</span>
                <span class="meta-value">{{ selectedRequest.requester }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">상태</span>
                <DxSelectBox
                  v-model:value="selectedRequest.status"
                  :items="['PENDING','IN_PROGRESS','DONE']"
                  styling-mode="filled"
                  @value-changed="e => patchRequestStatus(selectedRequest, e.value)"
                />
              </div>
              <div class="meta-item">
                <span class="meta-label">우선순위</span>
                <span class="meta-value">{{ { 1:'긴급', 2:'보통', 3:'여유' }[selectedRequest.priority] }}</span>
              </div>
              <div class="meta-item" v-if="selectedRequest.due_date">
                <span class="meta-label">기한</span>
                <span class="meta-value">{{ formatShortDate(selectedRequest.due_date) }}</span>
              </div>
            </div>
            <div class="detail-section" v-if="selectedRequest.sample_info">
              <h4 class="section-label">시료 정보</h4>
              <p class="detail-abstract">{{ selectedRequest.sample_info }}</p>
            </div>
            <div class="detail-section" v-if="selectedRequest.note">
              <h4 class="section-label">노트</h4>
              <p class="detail-abstract">{{ selectedRequest.note }}</p>
            </div>

            <!-- 연관 논문 -->
            <div class="detail-section">
              <h4 class="section-label">
                연관 최신 논문
                <span v-if="reqPapersLoading" style="color:var(--text-dim); font-size:11px;"> 로딩중...</span>
              </h4>
              <div v-if="!reqPapersLoading && reqPapers.length === 0" class="no-results" style="padding:20px 0;">
                <p style="font-size:13px;">연관 논문 없음 (카테고리 키워드 확인 필요)</p>
              </div>
              <ul class="req-paper-list">
                <li v-for="p in reqPapers" :key="p.seq" class="req-paper-item" @click="openDetail(p)">
                  <div class="req-paper-title">{{ p.title }}</div>
                  <div class="req-paper-meta">
                    <span class="card-category">{{ p.site_name }}</span>
                    <span class="card-pub">{{ formatShortDate(p.published_date) }}</span>
                    <span v-if="p.citation_count" class="citation-badge" style="font-size:12px;">{{ p.citation_count }}회 인용</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 새 의뢰 등록 팝업 -->
    <DxPopup
      v-model:visible="showNewRequestPopup"
      title="새 분석 의뢰 등록"
      :width="560"
      :height="'auto'"
      :drag-enabled="true"
      :hide-on-outside-click="true"
      :show-close-button="true"
    >
      <div class="req-form">
        <div class="req-form-row">
          <label class="req-form-label">의뢰 제목 *</label>
          <DxTextBox v-model:value="newReq.title" styling-mode="filled" placeholder="예: HBM TSV 단면 분석 의뢰" />
        </div>
        <div class="req-form-row">
          <label class="req-form-label">의뢰자 *</label>
          <DxTextBox v-model:value="newReq.requester" styling-mode="filled" placeholder="이름" />
        </div>
        <div class="req-form-row">
          <label class="req-form-label">설비 / 분석법</label>
          <DxSelectBox
            v-model:value="newReq.category_id"
            :items="categories"
            display-expr="label"
            value-expr="category_id"
            styling-mode="filled"
            placeholder="선택..."
          />
        </div>
        <div class="req-form-row two-col">
          <div>
            <label class="req-form-label">우선순위</label>
            <DxSelectBox
              v-model:value="newReq.priority"
              :items="[{v:1,l:'긴급'},{v:2,l:'보통'},{v:3,l:'여유'}]"
              display-expr="l" value-expr="v"
              styling-mode="filled"
            />
          </div>
          <div>
            <label class="req-form-label">완료 기한</label>
            <DxDateBox v-model:value="newReq.due_date" styling-mode="filled" display-format="yyyy-MM-dd" type="date" />
          </div>
        </div>
        <div class="req-form-row">
          <label class="req-form-label">시료 정보</label>
          <DxTextArea v-model:value="newReq.sample_info" styling-mode="filled" :height="60" placeholder="시료 ID, 공정, 로트번호 등" />
        </div>
        <div class="req-form-row">
          <label class="req-form-label">노트</label>
          <DxTextArea v-model:value="newReq.note" styling-mode="filled" :height="60" placeholder="기타 요청 사항" />
        </div>
        <div class="req-form-actions">
          <button class="req-cancel-btn" @click="showNewRequestPopup = false">취소</button>
          <button class="req-submit-btn" @click="submitNewRequest">등록</button>
        </div>
      </div>
    </DxPopup>

    <!-- Detail Panel (DxDrawer alternative - custom slide panel) -->
    <Transition name="detail">
      <div v-if="selectedPaper" class="detail-overlay">
        <div class="detail-panel" @click.stop>
          <div class="detail-header">
            <button class="detail-close" @click="selectedPaper = null">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" stroke-width="2"/>
                <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2"/>
              </svg>
            </button>
            <span class="detail-category">{{ selectedPaper.site_name }}</span>
          </div>

          <div v-if="detailLoading" class="detail-loading">
            <DxLoadIndicator :visible="true" height="40" width="40" />
            <p style="color: var(--text-dim); margin-top: 12px;">Loading details...</p>
          </div>

          <div v-else class="detail-body">
            <h2 class="detail-title">{{ detailData?.title || selectedPaper.title }}</h2>

            <div class="detail-meta">
              <div class="meta-item">
                <span class="meta-label">AUTHORS</span>
                <span class="meta-value">{{ detailData?.authors || selectedPaper.authors || 'Unknown' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">JOURNAL</span>
                <span class="meta-value">{{ detailData?.journal || '-' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">PUBLISHED</span>
                <span class="meta-value">{{ formatShortDate(detailData?.published_date) }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">DB INDEXED</span>
                <span class="meta-value">{{ formatDateTime(detailData?.loaded_at) }}</span>
              </div>
              <div class="meta-item" v-if="detailData?.doi">
                <span class="meta-label">DOI</span>
                <span class="meta-value">{{ detailData.doi }}</span>
              </div>
              <div class="meta-item" v-if="detailData?.citation_count != null">
                <span class="meta-label">CITATIONS</span>
                <span class="meta-value citation-badge">{{ detailData.citation_count }}</span>
              </div>
            </div>

            <div class="detail-section" v-if="detailData?.abstract">
              <h4 class="section-label">ABSTRACT</h4>
              <p class="detail-abstract">{{ detailData.abstract }}</p>
            </div>

            <div class="detail-section" v-if="detailData?.keyword">
              <h4 class="section-label">KEYWORD</h4>
              <div class="detail-tags">
                <span
                  class="detail-tag"
                  @click="addKeywordFilter(detailData.keyword); selectedPaper = null"
                >
                  #{{ detailData.keyword }}
                </span>
              </div>
            </div>

            <a
              v-if="detailData?.url"
              :href="detailData.url"
              target="_blank"
              rel="noopener noreferrer"
              class="detail-link"
            >
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" fill="none" stroke="currentColor" stroke-width="2"/>
                <polyline points="15,3 21,3 21,9" fill="none" stroke="currentColor" stroke-width="2"/>
                <line x1="10" y1="14" x2="21" y2="3" stroke="currentColor" stroke-width="2"/>
              </svg>
              Open Original Paper
            </a>
          </div>
        </div>
      </div>
    </Transition>

    <!-- DxToast for notifications -->
    <DxToast
      v-model:visible="toastVisible"
      :message="toastMessage"
      :type="toastType"
      :display-time="2500"
      position="top right"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { fetchPapers, fetchPaperDetail, fetchSites, fetchKeywords, fetchStats,
         fetchCategories, fetchRequests, createRequest, updateRequest, fetchRequestPapers } from './api.js'

// DevExtreme Components
import DxDataGrid, {
  DxColumn, DxFilterRow, DxHeaderFilter, DxDataGridHeaderFilterSearch, DxGroupPanel, DxGrouping,
  DxExport, DxMasterDetail, DxPaging, DxPager, DxSearchPanel,
  DxColumnChooser, DxSummary, DxTotalItem, DxSelection, DxSorting, DxScrolling
} from 'devextreme-vue/data-grid'
import DxTabPanel, { DxItem as DxTabItem } from 'devextreme-vue/tab-panel'
import DxChart, {
  DxSeries as DxChartSeries,
  DxArgumentAxis,
  DxValueAxis,
  DxTooltip as DxChartTooltip,
  DxLegend as DxChartLegend,
  DxLabel as DxChartLabel,
  DxPoint as DxChartSeriesPoint,
  DxTitle as DxValueAxisTitle
} from 'devextreme-vue/chart'
import DxPieChart, {
  DxSeries as DxPieSeries,
  DxLabel as DxPieLabel,
  DxConnector as DxPieConnector,
  DxTooltip as DxPieTooltip,
  DxLegend as DxPieLegend
} from 'devextreme-vue/pie-chart'
import DxTagBox from 'devextreme-vue/tag-box'
import DxSelectBox from 'devextreme-vue/select-box'
import DxTextBox, { DxButton as DxTextBoxButton } from 'devextreme-vue/text-box'
import DxTextArea from 'devextreme-vue/text-area'
import DxDateBox from 'devextreme-vue/date-box'
import DxSlider from 'devextreme-vue/slider'
import DxPopup from 'devextreme-vue/popup'
import DxLoadPanel from 'devextreme-vue/load-panel'
import { DxLoadIndicator } from 'devextreme-vue/load-indicator'
import DxToast from 'devextreme-vue/toast'
import CustomStore from 'devextreme/data/custom_store'
import { exportDataGrid } from 'devextreme/excel_exporter'
import { Workbook } from 'exceljs'
import { saveAs } from 'file-saver'

// --- State ---
const papers = ref([])
const totalCount = ref(0)
const loading = ref(false)
const searchInput = ref('')
const activeSearch = ref('')
const selectedSites = ref([])
const selectedKeywords = ref([])
const sortBy = ref('loaded_at')
const selectedPaper = ref(null)
const detailData = ref(null)
const detailLoading = ref(false)
const sentinel = ref(null)
const activeTab = ref(0)

const sites = ref([])
const keywords = ref([])

const toastVisible = ref(false)
const toastMessage = ref('')
const toastType = ref('info')

const PAGE_SIZE = 40

// --- 고급 필터 State ---
const dateFrom     = ref('')
const dateTo       = ref('')
const minCitations = ref(0)

// --- 대시보드 State ---
const statsData = ref(null)

// --- 분석 의뢰 State ---
const categories        = ref([])
const requests          = ref([])
const selectedRequest   = ref(null)
const reqPapers         = ref([])
const reqPapersLoading  = ref(false)
const showNewRequestPopup = ref(false)
const reqStatusFilter   = ref('')
const newReq = ref({ title: '', requester: '', category_id: null, priority: 2, due_date: null, sample_info: '', note: '' })

const reqStatusOptions = [
  { key: '', label: '전체 상태' },
  { key: 'PENDING', label: '대기' },
  { key: 'IN_PROGRESS', label: '진행중' },
  { key: 'DONE', label: '완료' },
]

const sortOptions = [
  { key: 'loaded_at', label: 'DB Indexed (Latest)' },
  { key: 'published_date', label: 'Published Date' },
  { key: 'title', label: 'Title A-Z' },
]

const keywordNames = computed(() => keywords.value.map(k => k.keyword))

const hasMore = computed(() => papers.value.length < totalCount.value)

// --- DataGrid CustomStore ---
const gridDataSource = new CustomStore({
  key: 'seq',
  load: async (loadOptions) => {
    const params = new URLSearchParams()
    params.set('skip', loadOptions.skip || 0)
    params.set('take', loadOptions.take || 50)

    if (activeSearch.value) params.set('search', activeSearch.value)
    if (selectedSites.value.length === 1) params.set('site', selectedSites.value[0])
    if (selectedKeywords.value.length === 1) params.set('keyword', selectedKeywords.value[0])
    if (dateFrom.value)        params.set('date_from', dateFrom.value)
    if (dateTo.value)          params.set('date_to', dateTo.value)
    if (minCitations.value > 0) params.set('min_citations', minCitations.value)

    // Handle sorting from grid
    if (loadOptions.sort && loadOptions.sort.length > 0) {
      const s = loadOptions.sort[0]
      params.set('sort', s.selector)
      params.set('order', s.desc ? 'desc' : 'asc')
    } else {
      params.set('sort', 'loaded_at')
      params.set('order', 'desc')
    }

    try {
      const res = await fetchPapers(Object.fromEntries(params))
      return { data: res.data, totalCount: res.totalCount }
    } catch (e) {
      console.error('Grid load failed:', e)
      return { data: [], totalCount: 0 }
    }
  }
})

// --- Analytics Data ---
const siteChartData = computed(() => {
  if (keywords.value.length === 0 && sites.value.length === 0) return []
  // Aggregate from loaded papers for site distribution
  const map = {}
  papers.value.forEach(p => {
    const s = p.site_name || 'Unknown'
    map[s] = (map[s] || 0) + 1
  })
  return Object.entries(map)
    .map(([site, count]) => ({ site, count }))
    .sort((a, b) => b.count - a.count)
})

const topKeywordsData = computed(() => {
  return keywords.value.slice(0, 15).reverse()
})

const monthlyTrendData = computed(() => {
  const map = {}
  papers.value.forEach(p => {
    if (!p.loaded_at) return
    const d = new Date(p.loaded_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    map[key] = (map[key] || 0) + 1
  })
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }))
})

// --- Methods ---
async function reload() {
  loading.value = true
  papers.value = []
  totalCount.value = 0
  try {
    const site = selectedSites.value.length === 1 ? selectedSites.value[0] : ''
    const keyword = selectedKeywords.value.length === 1 ? selectedKeywords.value[0] : ''
    const res = await fetchPapers({
      skip: 0,
      take: PAGE_SIZE,
      search: activeSearch.value,
      keyword,
      site,
      sort: sortBy.value,
      order: sortBy.value === 'title' ? 'asc' : 'desc',
      date_from: dateFrom.value,
      date_to: dateTo.value,
      min_citations: minCitations.value > 0 ? minCitations.value : '',
    })
    papers.value = res.data
    totalCount.value = res.totalCount
  } catch (e) {
    console.error('Failed to load papers:', e)
    showToast('Failed to load papers', 'error')
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (loading.value || !hasMore.value) return
  loading.value = true
  try {
    const site = selectedSites.value.length === 1 ? selectedSites.value[0] : ''
    const keyword = selectedKeywords.value.length === 1 ? selectedKeywords.value[0] : ''
    const res = await fetchPapers({
      skip: papers.value.length,
      take: PAGE_SIZE,
      search: activeSearch.value,
      keyword,
      site,
      sort: sortBy.value,
      order: sortBy.value === 'title' ? 'asc' : 'desc',
      date_from: dateFrom.value,
      date_to: dateTo.value,
      min_citations: minCitations.value > 0 ? minCitations.value : '',
    })
    papers.value.push(...res.data)
    totalCount.value = res.totalCount
  } catch (e) {
    console.error('Failed to load more:', e)
  } finally {
    loading.value = false
  }
}

function doSearch() {
  activeSearch.value = searchInput.value.trim()
  reload()
}

function onSearchChanged(e) {
  if (!e.value) {
    activeSearch.value = ''
    reload()
  }
}

function addKeywordFilter(kw) {
  if (!selectedKeywords.value.includes(kw)) {
    selectedKeywords.value = [kw]
    reload()
    showToast(`Filtered by #${kw}`, 'info')
  } else {
    selectedKeywords.value = []
    reload()
  }
}

async function openDetail(paper) {
  selectedPaper.value = paper
  detailData.value = null
  detailLoading.value = true
  try {
    detailData.value = await fetchPaperDetail(paper.seq)
  } catch (e) {
    console.error('Failed to load detail:', e)
    detailData.value = paper
  } finally {
    detailLoading.value = false
  }
}

function onGridRowClick(e) {
  if (e.rowType === 'data') {
    openDetail(e.data)
  }
}

function onTabChanged(e) {
  activeTab.value = e.component.option('selectedIndex')
}

function handleBackdropClick(e) {
  if (selectedPaper.value && e.target.classList.contains('detail-overlay')) {
    selectedPaper.value = null
  }
}

function onExporting(e) {
  const workbook = new Workbook()
  const worksheet = workbook.addWorksheet('Papers')
  exportDataGrid({
    component: e.component,
    worksheet,
    autoFilterEnabled: true,
  }).then(() => {
    workbook.xlsx.writeBuffer().then(buffer => {
      saveAs(
        new Blob([buffer], { type: 'application/octet-stream' }),
        `papers_${new Date().toISOString().slice(0, 10)}.xlsx`
      )
    })
  })
  e.cancel = true
}

// --- 분석 의뢰 함수 ---
async function loadRequests() {
  try {
    const res = await fetchRequests({ status: reqStatusFilter.value })
    requests.value = res.data || []
  } catch (e) {
    console.error('의뢰 로드 실패:', e)
  }
}

async function onRequestRowClick(e) {
  if (e.rowType !== 'data') return
  selectedRequest.value = { ...e.data }
  reqPapers.value = []
  reqPapersLoading.value = true
  try {
    reqPapers.value = await fetchRequestPapers(e.data.request_id)
  } catch (err) {
    console.error('연관 논문 로드 실패:', err)
  } finally {
    reqPapersLoading.value = false
  }
}

async function patchRequestStatus(req, newStatus) {
  try {
    await updateRequest(req.request_id, { ...req, status: newStatus })
    await loadRequests()
    showToast(`상태 변경: ${newStatus}`, 'success')
  } catch (e) {
    showToast('상태 변경 실패', 'error')
  }
}

function openNewRequestForm() {
  newReq.value = { title: '', requester: '', category_id: null, priority: 2, due_date: null, sample_info: '', note: '' }
  showNewRequestPopup.value = true
}

async function submitNewRequest() {
  if (!newReq.value.title || !newReq.value.requester) {
    showToast('제목과 의뢰자를 입력하세요.', 'warning')
    return
  }
  try {
    await createRequest(newReq.value)
    showNewRequestPopup.value = false
    await loadRequests()
    showToast('의뢰가 등록됐습니다.', 'success')
  } catch (e) {
    showToast('등록 실패: ' + e.message, 'error')
  }
}

function clearAdvancedFilters() {
  dateFrom.value = ''
  dateTo.value = ''
  minCitations.value = 0
  reload()
}

function showToast(message, type = 'info') {
  toastMessage.value = message
  toastType.value = type
  toastVisible.value = true
}

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now - d) / (1000 * 60 * 60))
  if (diff < 1) return 'Just now'
  if (diff < 24) return `${diff}h ago`
  const days = Math.floor(diff / 24)
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

function formatShortDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  })
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

// Chart tooltip formatters
function pieLabel(pointInfo) {
  return `${pointInfo.argumentText}: ${pointInfo.valueText}`
}

function pieTooltip(pointInfo) {
  return { text: `${pointInfo.argumentText}\n${pointInfo.valueText} papers (${pointInfo.percentText})` }
}

function barTooltip(pointInfo) {
  return { text: `${pointInfo.argumentText}: ${pointInfo.valueText} papers` }
}

function trendTooltip(pointInfo) {
  return { text: `${pointInfo.argumentText}\n${pointInfo.valueText} papers indexed` }
}

// Keyword cloud styling
function getCloudStyle(cnt) {
  const maxCnt = keywords.value.length > 0 ? keywords.value[0].cnt : 1
  const ratio = cnt / maxCnt
  const size = 12 + ratio * 20
  const opacity = 0.5 + ratio * 0.5
  const colors = ['#00e5ff', '#b388ff', '#ff4081', '#69f0ae', '#ffd740']
  const color = colors[Math.floor(Math.random() * colors.length)]
  return {
    fontSize: `${size}px`,
    opacity,
    color,
  }
}

// Intersection Observer for infinite scroll
let observer = null
function setupObserver() {
  if (observer) observer.disconnect()
  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && hasMore.value && !loading.value) {
      loadMore()
    }
  }, { rootMargin: '200px' })
}

watch(sentinel, (el) => {
  if (el) {
    setupObserver()
    observer.observe(el)
  }
})

onMounted(async () => {
  const [, , sitesRes, kwRes, catRes, statsRes] = await Promise.allSettled([
    reload(),
    loadRequests(),
    fetchSites(),
    fetchKeywords(),
    fetchCategories(),
    fetchStats(),
  ])
  if (sitesRes.status === 'fulfilled') sites.value = sitesRes.value
  if (kwRes.status === 'fulfilled') keywords.value = kwRes.value
  if (catRes.status === 'fulfilled') {
    categories.value = catRes.value.map(c => ({ ...c, label: `${c.equipment} — ${c.method}` }))
  }
  if (statsRes.status === 'fulfilled') statsData.value = statsRes.value
})
</script>

<style>
:root {
  --bg: #0a0e1a;
  --bg2: #111827;
  --bg3: #1a2035;
  --cyan: #00e5ff;
  --cyan-dim: #00e5ff33;
  --purple: #b388ff;
  --purple-dim: #b388ff22;
  --magenta: #ff4081;
  --text: #e0e6ed;
  --text-dim: #8892a4;
  --border: #1e2a3a;
  --card-bg: #0f1629;
  --glow: 0 0 20px rgba(0, 229, 255, 0.15);
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: 'Segoe UI', 'Malgun Gothic', sans-serif;
  background: var(--bg);
  color: var(--text);
  overflow-x: hidden;
  min-height: 100vh;
}

.app {
  position: relative;
  min-height: 100vh;
}

/* === DevExtreme Dark Theme Overrides === */
.dx-widget {
  font-family: 'Segoe UI', 'Malgun Gothic', sans-serif !important;
}

/* Tab Panel Styling */
.main-tabs {
  position: relative;
  z-index: 2;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 32px 60px;
}

.main-tabs .dx-tabpanel-container {
  background: transparent !important;
}

.main-tabs .dx-tab {
  background: var(--bg2) !important;
  border-color: var(--border) !important;
  color: var(--text-dim) !important;
  transition: all 0.3s ease;
  padding: 10px 24px !important;
}

.main-tabs .dx-tab:hover {
  color: var(--cyan) !important;
  background: var(--bg3) !important;
}

.main-tabs .dx-tab-selected {
  background: var(--bg3) !important;
  color: var(--cyan) !important;
  border-bottom-color: var(--cyan) !important;
  box-shadow: 0 2px 12px rgba(0, 229, 255, 0.15);
}

.main-tabs .dx-tab-selected .dx-icon {
  color: var(--cyan) !important;
}

.main-tabs .dx-tabs-wrapper {
  border-bottom: 1px solid var(--border) !important;
}

.main-tabs .dx-multiview-wrapper {
  border: none !important;
}

.tab-content {
  min-height: 500px;
  padding-top: 20px;
  position: relative;
}

/* === DataGrid Premium Styling === */
.paper-datagrid {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border) !important;
}

.paper-datagrid .dx-datagrid {
  background: var(--card-bg) !important;
  color: var(--text) !important;
}

.paper-datagrid .dx-datagrid-headers {
  background: var(--bg2) !important;
  border-bottom: 2px solid var(--cyan) !important;
}

.paper-datagrid .dx-header-row td {
  color: var(--cyan) !important;
  font-weight: 600;
  letter-spacing: 0.5px;
  font-size: 12px;
  text-transform: uppercase;
}

.paper-datagrid .dx-data-row {
  cursor: pointer;
}

.paper-datagrid .dx-data-row:hover td {
  background: rgba(0, 229, 255, 0.05) !important;
}

.paper-datagrid .dx-row-focused td {
  background: rgba(0, 229, 255, 0.08) !important;
  color: var(--cyan) !important;
}

.paper-datagrid .dx-row-alt td {
  background: rgba(255, 255, 255, 0.02) !important;
}

.paper-datagrid .dx-datagrid-filter-row {
  background: var(--bg3) !important;
}

.paper-datagrid .dx-datagrid-search-panel {
  margin-left: 0;
}

.paper-datagrid .dx-datagrid-group-panel {
  background: var(--bg2) !important;
  border-bottom: 1px solid var(--border) !important;
}

.paper-datagrid .dx-toolbar {
  background: var(--bg2) !important;
  padding: 8px !important;
  border-bottom: 1px solid var(--border) !important;
}

.paper-datagrid .dx-datagrid-pager {
  background: var(--bg2) !important;
  border-top: 1px solid var(--border) !important;
}

.paper-datagrid .dx-page-size, .paper-datagrid .dx-page {
  color: var(--text-dim) !important;
}

.paper-datagrid .dx-page.dx-selection {
  background: var(--cyan) !important;
  color: var(--bg) !important;
}

.paper-datagrid .dx-group-row {
  background: var(--bg3) !important;
  color: var(--purple) !important;
  font-weight: 600;
}

.paper-datagrid .dx-master-detail-cell {
  background: var(--bg2) !important;
  padding: 20px 28px !important;
}

/* Grid cell templates */
.grid-title-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 0;
}

.grid-title {
  font-weight: 600;
  color: var(--text);
  line-height: 1.4;
}

.grid-abstract-hint {
  font-size: 11px;
  color: var(--text-dim);
  line-height: 1.4;
}

.grid-keyword-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 12px;
  background: var(--cyan-dim);
  color: var(--cyan);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.grid-keyword-badge:hover {
  background: var(--cyan);
  color: var(--bg);
}

.grid-no-data {
  color: var(--text-dim);
  opacity: 0.5;
}

.grid-doi-link {
  color: var(--cyan);
  font-size: 11px;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
  max-width: 150px;
}

.grid-doi-link:hover {
  text-decoration: underline;
  text-shadow: 0 0 8px var(--cyan-dim);
}

/* Master Detail */
.master-detail-content {
  padding: 8px 0;
}

.md-section {
  margin-bottom: 20px;
}

.md-label {
  font-size: 11px;
  letter-spacing: 2px;
  color: var(--cyan);
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border);
}

.md-text {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text);
  white-space: pre-wrap;
}

.md-meta-grid {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.md-meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.md-meta-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--text-dim);
  text-transform: uppercase;
}

.md-meta-value {
  font-size: 14px;
  color: var(--text);
}

.md-link {
  color: var(--cyan);
  text-decoration: none;
  transition: all 0.2s;
}

.md-link:hover {
  text-decoration: underline;
  text-shadow: 0 0 8px var(--cyan-dim);
}

/* === DxTextBox / DxTagBox / DxSelectBox Overrides === */
.search-textbox {
  width: 100%;
}

.search-textbox .dx-texteditor-input {
  color: var(--text) !important;
  font-size: 15px !important;
}

.filter-tagbox {
  flex: 1;
  min-width: 200px;
}

.sort-select {
  min-width: 200px;
}

.dx-texteditor.dx-editor-filled {
  background: var(--bg2) !important;
  border: 1px solid var(--border) !important;
  border-radius: 10px !important;
  transition: all 0.3s ease;
}

.dx-texteditor.dx-editor-filled.dx-state-focused {
  border-color: var(--cyan) !important;
  box-shadow: var(--glow) !important;
}

.dx-texteditor.dx-editor-filled .dx-texteditor-input {
  color: var(--text) !important;
}

.dx-tag {
  background: var(--cyan-dim) !important;
  border: 1px solid var(--cyan) !important;
  border-radius: 12px !important;
  color: var(--cyan) !important;
}

.dx-tag .dx-tag-content {
  color: var(--cyan) !important;
}

.dx-tag .dx-tag-remove-button::before,
.dx-tag .dx-tag-remove-button::after {
  background-color: var(--cyan) !important;
}

.dx-selectbox-popup-wrapper .dx-list-item,
.dx-tagbox-popup-wrapper .dx-list-item {
  color: var(--text) !important;
}

.dx-selectbox-popup-wrapper .dx-list-item.dx-state-hover,
.dx-tagbox-popup-wrapper .dx-list-item.dx-state-hover {
  background: var(--cyan-dim) !important;
}

.dx-selectbox-popup-wrapper .dx-list-item.dx-list-item-selected,
.dx-tagbox-popup-wrapper .dx-list-item.dx-list-item-selected {
  background: rgba(0, 229, 255, 0.15) !important;
  color: var(--cyan) !important;
}

/* === Analytics Dashboard === */
.analytics-tab {
  padding-top: 12px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.analytics-card {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.analytics-card:hover {
  border-color: rgba(0, 229, 255, 0.3);
  box-shadow: 0 4px 24px rgba(0, 229, 255, 0.08);
}

.analytics-card.wide {
  grid-column: 1 / -1;
}

.analytics-card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--text);
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
  text-transform: uppercase;
}

/* Chart theme overrides */
.dx-chart, .dx-pie-chart {
  background: transparent !important;
}

.dxc-title text {
  fill: var(--text) !important;
}

.dxc-val-title text, .dxc-arg-title text {
  fill: var(--text-dim) !important;
}

.dxc-val-line, .dxc-arg-line {
  stroke: var(--border) !important;
}

.dxc-val-tick, .dxc-arg-tick {
  stroke: var(--border) !important;
}

.dxc-val-grid line, .dxc-arg-grid line {
  stroke: var(--border) !important;
  opacity: 0.4;
}

.dxc-labels text {
  fill: var(--text-dim) !important;
}

.dxc-legend text {
  fill: var(--text-dim) !important;
}

/* Keyword Cloud */
.keyword-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
  justify-content: center;
  padding: 16px;
  min-height: 120px;
}

.cloud-tag {
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 4px 8px;
  border-radius: 6px;
  white-space: nowrap;
}

.cloud-tag:hover {
  background: rgba(0, 229, 255, 0.1);
  transform: scale(1.15);
  text-shadow: 0 0 10px currentColor;
}

.cloud-tag sup {
  font-size: 0.7em;
  opacity: 0.6;
  margin-left: 2px;
}

/* === Animated grid background === */
.grid-bg {
  position: fixed;
  inset: 0;
  background-image:
    linear-gradient(var(--border) 1px, transparent 1px),
    linear-gradient(90deg, var(--border) 1px, transparent 1px);
  background-size: 60px 60px;
  opacity: 0.3;
  pointer-events: none;
  z-index: 0;
  animation: gridPulse 8s ease-in-out infinite;
}

@keyframes gridPulse {
  0%, 100% { opacity: 0.2; }
  50% { opacity: 0.35; }
}

.scanline {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, transparent, var(--cyan), transparent);
  opacity: 0.4;
  z-index: 1;
  animation: scanMove 4s linear infinite;
  pointer-events: none;
}

@keyframes scanMove {
  0% { top: -4px; }
  100% { top: 100vh; }
}

/* === Header === */
.header {
  position: relative;
  z-index: 2;
  background: linear-gradient(180deg, var(--bg2) 0%, transparent 100%);
  border-bottom: 1px solid var(--border);
  padding: 24px 32px;
}

.header-content {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  animation: logoRotate 20s linear infinite;
}

@keyframes logoRotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 4px;
  color: var(--cyan);
  text-shadow: 0 0 30px var(--cyan-dim);
}

.subtitle {
  font-size: 12px;
  letter-spacing: 2px;
  color: var(--text-dim);
  text-transform: uppercase;
}

.stats-bar {
  display: flex;
  gap: 24px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  min-width: 80px;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--cyan);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: 10px;
  letter-spacing: 2px;
  color: var(--text-dim);
}

/* === Controls === */
.controls {
  position: relative;
  z-index: 2;
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px 32px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar-row {
  display: flex;
  gap: 12px;
}

.filter-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

/* === Loading === */
.loading-spinner {
  width: 48px;
  height: 48px;
  border: 3px solid var(--border);
  border-top-color: var(--cyan);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-spinner.small {
  width: 28px;
  height: 28px;
  border-width: 2px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* === Paper Card Grid === */
.paper-grid {
  padding: 0;
}

.grid-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 20px;
}

.paper-card {
  perspective: 1000px;
  cursor: pointer;
}

.card-inner {
  position: relative;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  transform: translateZ(0);
}

.card-inner:hover {
  border-color: var(--cyan);
  transform: translateY(-6px) rotateX(2deg);
  box-shadow:
    0 20px 40px rgba(0, 0, 0, 0.4),
    0 0 30px rgba(0, 229, 255, 0.1),
    inset 0 1px 0 rgba(0, 229, 255, 0.1);
}

.card-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle at 30% 30%, var(--cyan-dim), transparent 60%);
  opacity: 0;
  transition: opacity 0.4s;
  pointer-events: none;
}

.card-inner:hover .card-glow { opacity: 1; }

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.card-category {
  padding: 3px 10px;
  border: 1px solid var(--purple);
  border-radius: 10px;
  font-size: 11px;
  color: var(--purple);
  letter-spacing: 1px;
}

.card-date {
  font-size: 11px;
  color: var(--text-dim);
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  margin-bottom: 8px;
  color: var(--text);
  transition: color 0.3s;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-inner:hover .card-title { color: var(--cyan); }

.card-authors {
  font-size: 13px;
  color: var(--text-dim);
  margin-bottom: 10px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-abstract {
  font-size: 13px;
  color: var(--text-dim);
  line-height: 1.6;
  margin-bottom: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.card-tag {
  padding: 2px 8px;
  border-radius: 10px;
  background: var(--cyan-dim);
  color: var(--cyan);
  font-size: 11px;
  transition: all 0.2s;
  cursor: pointer;
}

.card-tag:hover {
  background: var(--cyan);
  color: var(--bg);
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.card-source {
  font-size: 11px;
  color: var(--purple);
  letter-spacing: 0.5px;
  max-width: 70%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-pub {
  font-size: 11px;
  color: var(--text-dim);
}

/* Card TransitionGroup */
.card-enter-active { transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94); }
.card-leave-active { transition: all 0.3s ease; position: absolute; }
.card-enter-from { opacity: 0; transform: translateY(30px) scale(0.95); }
.card-leave-to { opacity: 0; transform: scale(0.9); }
.card-move { transition: transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94); }

/* === No Results === */
.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 0;
  color: var(--text-dim);
  font-size: 16px;
}

/* === Load More === */
.load-more-area {
  display: flex;
  justify-content: center;
  padding: 40px 0;
}

.load-more-btn {
  padding: 12px 32px;
  border: 1px solid var(--cyan);
  border-radius: 12px;
  background: transparent;
  color: var(--cyan);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 1px;
}

.load-more-btn:hover {
  background: var(--cyan);
  color: var(--bg);
  box-shadow: 0 0 20px rgba(0, 229, 255, 0.3);
}

/* === Detail Panel === */
.detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  z-index: 100;
  display: flex;
  justify-content: flex-end;
}

.detail-panel {
  width: 600px;
  max-width: 90vw;
  height: 100vh;
  background: var(--bg2);
  border-left: 1px solid var(--cyan);
  box-shadow: -20px 0 60px rgba(0, 229, 255, 0.1);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 28px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.detail-close {
  background: none;
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text-dim);
  cursor: pointer;
  padding: 6px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
}

.detail-close:hover {
  border-color: var(--magenta);
  color: var(--magenta);
}

.detail-category {
  padding: 4px 14px;
  border: 1px solid var(--purple);
  border-radius: 12px;
  font-size: 12px;
  color: var(--purple);
  letter-spacing: 1px;
}

.detail-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
}

.detail-body {
  padding: 28px;
  flex: 1;
}

.detail-title {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--text);
  margin-bottom: 24px;
}

.detail-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 28px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.meta-label {
  font-size: 10px;
  letter-spacing: 2px;
  color: var(--text-dim);
}

.meta-value {
  font-size: 14px;
  color: var(--text);
}

.citation-badge {
  color: var(--cyan) !important;
  font-weight: 700;
  font-size: 18px !important;
}

.detail-section {
  margin-bottom: 24px;
}

.section-label {
  font-size: 11px;
  letter-spacing: 2px;
  color: var(--cyan);
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border);
}

.detail-abstract {
  font-size: 15px;
  line-height: 1.8;
  color: var(--text);
  white-space: pre-wrap;
}

.detail-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-tag {
  padding: 5px 14px;
  border: 1px solid var(--cyan);
  border-radius: 14px;
  background: var(--cyan-dim);
  color: var(--cyan);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.detail-tag:hover {
  background: var(--cyan);
  color: var(--bg);
}

.detail-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  background: transparent;
  border: 1px solid var(--cyan);
  border-radius: 12px;
  color: var(--cyan);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  letter-spacing: 1px;
  transition: all 0.3s;
  margin-top: 8px;
}

.detail-link:hover {
  background: var(--cyan);
  color: var(--bg);
  box-shadow: 0 0 30px rgba(0, 229, 255, 0.3);
}

/* Detail transition */
.detail-enter-active { transition: opacity 0.3s ease; }
.detail-enter-active .detail-panel { transition: transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94); }
.detail-leave-active { transition: opacity 0.3s ease; }
.detail-leave-active .detail-panel { transition: transform 0.3s ease; }
.detail-enter-from { opacity: 0; }
.detail-enter-from .detail-panel { transform: translateX(100%); }
.detail-leave-to { opacity: 0; }
.detail-leave-to .detail-panel { transform: translateX(100%); }

/* === DxLoadPanel Override === */
.dx-loadpanel-content {
  background: var(--bg2) !important;
  border: 1px solid var(--cyan) !important;
  border-radius: 12px !important;
  box-shadow: 0 0 40px rgba(0, 229, 255, 0.2) !important;
}

.dx-loadpanel-message {
  color: var(--cyan) !important;
  letter-spacing: 1px;
}

/* === DxToast Override === */
.dx-toast-message {
  font-family: 'Segoe UI', 'Malgun Gothic', sans-serif !important;
}

/* === 분석 의뢰 탭 === */
.req-tab { padding-top: 12px; }
.req-toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.req-status-filter { min-width: 160px; }
.req-new-btn {
  margin-left: auto; padding: 8px 20px; background: transparent;
  border: 1px solid var(--cyan); border-radius: 10px; color: var(--cyan);
  font-size: 13px; cursor: pointer; transition: all 0.2s; letter-spacing: 0.5px;
}
.req-new-btn:hover { background: var(--cyan); color: var(--bg); }
.req-datagrid { border-radius: 12px; overflow: hidden; border: 1px solid var(--border) !important; }
.req-datagrid .dx-datagrid { background: var(--card-bg) !important; color: var(--text) !important; }
.req-datagrid .dx-datagrid-headers { background: var(--bg2) !important; border-bottom: 2px solid var(--purple) !important; }
.req-datagrid .dx-header-row td { color: var(--purple) !important; font-weight: 600; font-size: 12px; text-transform: uppercase; }
.req-datagrid .dx-data-row { cursor: pointer; }
.req-datagrid .dx-data-row:hover td { background: rgba(179,136,255,0.05) !important; }
.req-datagrid .dx-row-alt td { background: rgba(255,255,255,0.02) !important; }
.req-datagrid .dx-datagrid-pager { background: var(--bg2) !important; border-top: 1px solid var(--border) !important; }
.req-status-badge { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.req-status-pending     { background: rgba(136,146,164,0.2); color: var(--text-dim); }
.req-status-in_progress { background: rgba(255,215,64,0.15); color: #ffd740; }
.req-status-done        { background: rgba(105,240,174,0.15); color: #69f0ae; }
.req-priority-1 { color: #ff4081; font-weight: 700; }
.req-priority-2 { color: var(--text-dim); }
.req-priority-3 { color: var(--text-dim); opacity: 0.6; }
.req-paper-list { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 10px; }
.req-paper-item { padding: 12px; border: 1px solid var(--border); border-radius: 10px; cursor: pointer; transition: all 0.2s; }
.req-paper-item:hover { border-color: var(--cyan); background: rgba(0,229,255,0.04); }
.req-paper-title { font-size: 13px; font-weight: 600; color: var(--text); line-height: 1.4; margin-bottom: 6px; }
.req-paper-meta { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.req-form { padding: 8px 4px; display: flex; flex-direction: column; gap: 14px; }
.req-form-row { display: flex; flex-direction: column; gap: 6px; }
.req-form-row.two-col { flex-direction: row; gap: 16px; }
.req-form-row.two-col > div { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.req-form-label { font-size: 11px; letter-spacing: 1.5px; color: var(--text-dim); text-transform: uppercase; }
.req-form-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 4px; }
.req-cancel-btn { padding: 8px 20px; background: transparent; border: 1px solid var(--border); border-radius: 8px; color: var(--text-dim); cursor: pointer; transition: all 0.2s; }
.req-cancel-btn:hover { border-color: var(--magenta); color: var(--magenta); }
.req-submit-btn { padding: 8px 24px; background: var(--cyan); border: none; border-radius: 8px; color: var(--bg); font-weight: 700; cursor: pointer; transition: all 0.2s; }
.req-submit-btn:hover { box-shadow: 0 0 16px rgba(0,229,255,0.4); }
.dx-popup-wrapper .dx-overlay-content { background: var(--bg2) !important; border: 1px solid var(--border) !important; border-radius: 16px !important; }
.dx-popup-wrapper .dx-popup-title { background: var(--bg3) !important; border-bottom: 1px solid var(--border) !important; }

/* === Export button styling === */
.dx-datagrid-export-button .dx-icon {
  color: var(--cyan) !important;
}

/* === Column Chooser === */
.dx-datagrid-column-chooser {
  background: var(--bg2) !important;
  border: 1px solid var(--border) !important;
}

.dx-popup-title {
  background: var(--bg3) !important;
  color: var(--cyan) !important;
}

/* === Scrollbar === */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--bg); }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: var(--cyan); }

/* === Responsive === */
@media (max-width: 768px) {
  .header { padding: 16px; }
  .header-content { flex-direction: column; align-items: flex-start; }
  .controls { padding: 16px; }
  .main-tabs { padding: 0 16px 40px; }
  .grid-container { grid-template-columns: 1fr; }
  .detail-panel { width: 100vw; }
  .detail-meta { grid-template-columns: 1fr; }
  .stats-bar { gap: 12px; }
  .filter-row { flex-direction: column; }
  .filter-tagbox { min-width: 100%; }
  .analytics-grid { grid-template-columns: 1fr; }
  .filter-row-2 { flex-direction: column; gap: 8px; }
  .kpi-row { grid-template-columns: repeat(2, 1fr); }
  .dashboard-charts { grid-template-columns: 1fr; }
}

/* === 고급 필터 행 === */
.filter-row-2 {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 24px 0;
  flex-wrap: wrap;
}
.date-filter { width: 160px; }
.date-sep { color: var(--text-dim); font-size: 14px; }
.citation-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 200px;
  max-width: 340px;
}
.filter-label {
  color: var(--text-dim);
  font-size: 12px;
  white-space: nowrap;
  min-width: 110px;
}
.citation-slider { flex: 1; }
.clear-filter-btn {
  background: rgba(255,64,129,0.15);
  border: 1px solid rgba(255,64,129,0.4);
  color: var(--magenta);
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.2s;
}
.clear-filter-btn:hover { background: rgba(255,64,129,0.28); }

/* === 대시보드 탭 === */
.dashboard-tab { padding-top: 16px; }
.kpi-section-title {
  color: var(--text-dim);
  font-size: 11px;
  letter-spacing: 2px;
  text-transform: uppercase;
  padding: 0 4px 8px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 14px;
}
.kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
  margin-bottom: 28px;
}
.kpi-card {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition: border-color 0.2s;
}
.kpi-card:hover { border-color: var(--cyan-dim); }
.kpi-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--cyan);
  line-height: 1;
}
.kpi-label {
  font-size: 11px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 1px;
}
.kpi-highlight { border-color: rgba(0,229,255,0.35); }
.kpi-highlight .kpi-value { color: #fff; }
.kpi-pending .kpi-value  { color: #8892a4; }
.kpi-inprogress .kpi-value { color: #ffd740; }
.kpi-done .kpi-value     { color: #69f0ae; }

.dashboard-charts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}
.dashboard-chart-box {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
}
.chart-title {
  color: var(--text-dim);
  font-size: 12px;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin: 0 0 12px;
}
</style>
