<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title }}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a2e; font-size: 12px; line-height: 1.5; }

        .header { background: linear-gradient(135deg, #4472C4 0%, #2a5298 100%); color: white; padding: 30px 40px; }
        .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
        .header .subtitle { font-size: 13px; opacity: 0.85; }
        .header .meta { margin-top: 12px; font-size: 11px; opacity: 0.7; display: flex; gap: 20px; }

        .content { padding: 30px 40px; }

        .stats-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 30px; }
        .stat-box { flex: 1; min-width: 120px; background: #f8f9fc; border: 1px solid #e2e6ef; border-radius: 8px; padding: 14px 16px; text-align: center; }
        .stat-box .value { font-size: 22px; font-weight: 700; color: #4472C4; }
        .stat-box .label { font-size: 10px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }

        .section { margin-bottom: 28px; }
        .section-title { font-size: 14px; font-weight: 600; color: #1a1a2e; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 2px solid #4472C4; }

        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        thead th { background: #4472C4; color: white; padding: 8px 12px; text-align: left; font-weight: 600; }
        tbody td { padding: 7px 12px; border-bottom: 1px solid #e8e8e8; }
        tbody tr:nth-child(even) { background: #f8f9fc; }
        tbody tr:hover { background: #eef2f9; }

        .total-row td { font-weight: 700; border-top: 2px solid #4472C4; background: #eef2f9; }

        .chart-section { margin: 24px 0; }
        .bar-chart { width: 100%; }
        .bar-row { display: flex; align-items: center; margin-bottom: 6px; }
        .bar-label { width: 80px; font-size: 10px; color: #555; text-align: right; padding-right: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .bar-track { flex: 1; height: 18px; background: #f0f0f0; border-radius: 4px; overflow: hidden; position: relative; }
        .bar-fill { height: 100%; background: linear-gradient(90deg, #4472C4, #5B9BD5); border-radius: 4px; min-width: 2px; transition: width 0.3s; }
        .bar-value { width: 50px; font-size: 10px; color: #333; padding-left: 8px; font-weight: 600; }

        .engagement-grid { display: flex; flex-wrap: wrap; gap: 12px; }
        .engagement-box { flex: 1; min-width: 130px; background: #f0f4ff; border: 1px solid #d0daf0; border-radius: 8px; padding: 14px; text-align: center; }
        .engagement-box .metric { font-size: 20px; font-weight: 700; color: #2a5298; }
        .engagement-box .metric-label { font-size: 10px; color: #555; margin-top: 2px; }

        .footer { margin-top: 40px; padding: 16px 40px; background: #f8f9fc; border-top: 1px solid #e2e6ef; text-align: center; font-size: 10px; color: #999; }

        .growth-indicator { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 600; }
        .growth-positive { background: #e6f7e6; color: #1a8d1a; }
        .growth-negative { background: #fde8e8; color: #cc2222; }
        .growth-neutral { background: #f0f0f0; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{ $title }}</h1>
        <div class="subtitle">UniLink Admin Analytics Report</div>
        <div class="meta">
            <span>Date Range: Last {{ $days }} days</span>
            <span>Generated: {{ $generatedAt }}</span>
        </div>
    </div>

    <div class="content">
        {{-- Overview Statistics --}}
        @if(!empty($stats))
        <div class="section">
            <div class="section-title">Platform Overview</div>
            <table>
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th style="text-align: right;">Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Total Users</td><td style="text-align: right;">{{ number_format($stats['totalUsers'] ?? 0) }}</td></tr>
                    <tr><td>Total Posts</td><td style="text-align: right;">{{ number_format($stats['totalPosts'] ?? 0) }}</td></tr>
                    <tr><td>Total Organizations</td><td style="text-align: right;">{{ number_format($stats['totalOrganizations'] ?? 0) }}</td></tr>
                    <tr><td>Total Groups</td><td style="text-align: right;">{{ number_format($stats['totalGroups'] ?? 0) }}</td></tr>
                    <tr><td>Total Comments</td><td style="text-align: right;">{{ number_format($stats['totalComments'] ?? 0) }}</td></tr>
                    <tr><td>Total Reactions</td><td style="text-align: right;">{{ number_format($stats['totalReactions'] ?? 0) }}</td></tr>
                    <tr><td>Total Scholarships</td><td style="text-align: right;">{{ number_format($stats['totalScholarships'] ?? 0) }}</td></tr>
                    <tr><td>New Users This Month</td><td style="text-align: right;">{{ number_format($stats['newUsersThisMonth'] ?? 0) }}</td></tr>
                    <tr><td>Active Users Today</td><td style="text-align: right;">{{ number_format($stats['activeUsersToday'] ?? 0) }}</td></tr>
                </tbody>
            </table>
        </div>
        @endif

        {{-- Growth Rates --}}
        @if(!empty($growthRates))
        <div class="section">
            <div class="section-title">Growth Rates (Month over Month)</div>
            <table>
                <thead>
                    <tr>
                        <th>Category</th>
                        <th style="text-align: right;">Growth Rate</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($growthRates as $category => $rate)
                    <tr>
                        <td>{{ ucfirst($category) }}</td>
                        <td style="text-align: right;">
                            <span class="growth-indicator {{ $rate > 0 ? 'growth-positive' : ($rate < 0 ? 'growth-negative' : 'growth-neutral') }}">
                                {{ $rate > 0 ? '+' : '' }}{{ number_format($rate, 1) }}%
                            </span>
                        </td>
                    </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
        @endif

        {{-- Engagement Metrics --}}
        @if(!empty($engagement))
        <div class="section">
            <div class="section-title">Engagement Metrics</div>
            <table>
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th style="text-align: right;">Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Engagement Rate</td><td style="text-align: right;">{{ $engagement['engagementRate'] }}%</td></tr>
                    <tr><td>Avg Posts per User</td><td style="text-align: right;">{{ $engagement['avgPostsPerUser'] }}</td></tr>
                    <tr><td>Avg Comments per Post</td><td style="text-align: right;">{{ $engagement['avgCommentsPerPost'] }}</td></tr>
                    <tr><td>Avg Reactions per Post</td><td style="text-align: right;">{{ $engagement['avgReactionsPerPost'] }}</td></tr>
                </tbody>
            </table>
        </div>
        @endif

        {{-- Registration Trends --}}
        @if(!empty($registrations))
        <div class="section">
            <div class="section-title">User Registration Trends</div>
            @php
                $maxCount = max(array_column($registrations, 'count'));
            @endphp
            <div class="chart-section">
                <div class="bar-chart">
                    @foreach(array_slice($registrations, -14) as $entry)
                    <div class="bar-row">
                        <div class="bar-label">{{ \Carbon\Carbon::parse($entry['date'])->format('M d') }}</div>
                        <div class="bar-track">
                            <div class="bar-fill" style="width: {{ $maxCount > 0 ? ($entry['count'] / $maxCount) * 100 : 0 }}%"></div>
                        </div>
                        <div class="bar-value">{{ $entry['count'] }}</div>
                    </div>
                    @endforeach
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th style="text-align: right;">Registrations</th>
                    </tr>
                </thead>
                <tbody>
                    @php $totalRegistrations = 0; @endphp
                    @foreach($registrations as $entry)
                    @php $totalRegistrations += $entry['count']; @endphp
                    <tr>
                        <td>{{ \Carbon\Carbon::parse($entry['date'])->format('M d, Y') }}</td>
                        <td style="text-align: right;">{{ $entry['count'] }}</td>
                    </tr>
                    @endforeach
                    <tr class="total-row">
                        <td>Total</td>
                        <td style="text-align: right;">{{ $totalRegistrations }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
        @endif

        {{-- Content Activity --}}
        @if(!empty($contentActivity))
        <div class="section" style="page-break-before: always;">
            <div class="section-title">Content Activity Trends</div>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th style="text-align: right;">Posts</th>
                        <th style="text-align: right;">Comments</th>
                        <th style="text-align: right;">Reactions</th>
                    </tr>
                </thead>
                <tbody>
                    @php $totalPosts = 0; $totalComments = 0; $totalReactions = 0; @endphp
                    @foreach($contentActivity as $entry)
                    @php
                        $totalPosts += $entry['posts'];
                        $totalComments += $entry['comments'];
                        $totalReactions += $entry['reactions'];
                    @endphp
                    <tr>
                        <td>{{ \Carbon\Carbon::parse($entry['date'])->format('M d, Y') }}</td>
                        <td style="text-align: right;">{{ $entry['posts'] }}</td>
                        <td style="text-align: right;">{{ $entry['comments'] }}</td>
                        <td style="text-align: right;">{{ $entry['reactions'] }}</td>
                    </tr>
                    @endforeach
                    <tr class="total-row">
                        <td>Total</td>
                        <td style="text-align: right;">{{ $totalPosts }}</td>
                        <td style="text-align: right;">{{ $totalComments }}</td>
                        <td style="text-align: right;">{{ $totalReactions }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
        @endif

        {{-- Top Departments --}}
        @if(!empty($departments))
        <div class="section">
            <div class="section-title">Top Departments</div>
            @php
                $maxUsers = max(array_column($departments, 'users'));
            @endphp
            <div class="chart-section">
                <div class="bar-chart">
                    @foreach(array_slice($departments, 0, 10) as $dept)
                    <div class="bar-row">
                        <div class="bar-label" title="{{ $dept['department'] }}">{{ Str::limit($dept['department'], 12) }}</div>
                        <div class="bar-track">
                            <div class="bar-fill" style="width: {{ $maxUsers > 0 ? ($dept['users'] / $maxUsers) * 100 : 0 }}%"></div>
                        </div>
                        <div class="bar-value">{{ $dept['users'] }} users</div>
                    </div>
                    @endforeach
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Department</th>
                        <th style="text-align: right;">Users</th>
                        <th style="text-align: right;">Posts</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($departments as $dept)
                    <tr>
                        <td>{{ $dept['department'] }}</td>
                        <td style="text-align: right;">{{ $dept['users'] }}</td>
                        <td style="text-align: right;">{{ $dept['posts'] }}</td>
                    </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
        @endif
    </div>

    <div class="footer">
        <p>AcadSphere Analytics Report &mdash; Generated on {{ $generatedAt }} &mdash; Confidential</p>
    </div>
</body>
</html>
