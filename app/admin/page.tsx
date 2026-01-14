'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell, PieChart, Pie 
} from 'recharts';
import * as XLSX from 'xlsx';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Download, AlertTriangle, Users, Calendar, CheckCircle2 } from 'lucide-react';

interface Stats {
  totalUsers: number;
  totalShifts: number;
  chartData: any[]; // Daily coverage data
  shiftDistribution: any[]; // Pie chart data
  users: any[];
  chartDataDaily: any[];
}

interface Gap {
  date: string;
  shift: string;
  count: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [criticalGaps, setCriticalGaps] = useState<Gap[]>([]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      if (response.ok) {
        const data = await response.json();
        
        // Process data for charts
        const dailyData: Record<string, { date: string; AM: number; PM: number; FULL: number }> = {};
        
        if (data.users && Array.isArray(data.users)) {
            data.users.forEach((user: any) => {
                if (user.availability) {
                    Object.entries(user.availability).forEach(([date, shift]) => {
                        if (!dailyData[date]) {
                            dailyData[date] = { date, AM: 0, PM: 0, FULL: 0 };
                        }
                        if (shift === 'AM') dailyData[date].AM++;
                        else if (shift === 'PM') dailyData[date].PM++;
                        else if (shift === 'FULL') dailyData[date].FULL++;
                    });
                }
            });
        }

        const processedDailyData = Object.values(dailyData).sort((a, b) => 
            new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        // Calculate Critical Gaps (< 7 staff)
        const gaps: Gap[] = [];
        processedDailyData.forEach(day => {
            if (day.AM < 7) gaps.push({ date: day.date, shift: 'AM', count: day.AM });
            if (day.PM < 7) gaps.push({ date: day.date, shift: 'PM', count: day.PM });
        });

        // Shift Distribution
        const distribution = [
            { name: 'AM Shift', value: data.chartData?.find((d:any) => d.name === 'AM Shift')?.value || 0, fill: '#3b82f6' },
            { name: 'PM Shift', value: data.chartData?.find((d:any) => d.name === 'PM Shift')?.value || 0, fill: '#f97316' },
            { name: 'Full Day', value: data.chartData?.find((d:any) => d.name === 'Full Day')?.value || 0, fill: '#16a34a' },
        ];

        setStats({ ...data, chartDataDaily: processedDailyData, shiftDistribution: distribution });
        setCriticalGaps(gaps.sort((a,b) => a.count - b.count));
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadExcel = () => {
    if (!stats) return;
    const rows: any[] = [];
    stats.users.forEach(user => {
      Object.entries(user.availability).forEach(([date, shift]) => {
        rows.push({
          'First Name': user.firstName,
          'Last Name': user.lastName,
          'Email': user.email,
          'Date': date,
          'Shift': shift
        });
      });
    });
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Availability');
    XLSX.writeFile(workbook, `HyperCare_Availability_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const downloadJSON = () => {
    if (!stats) return;
    const dataStr = JSON.stringify(stats.users, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HyperCare_Data_${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) return <div className="p-8">Loading dashboard...</div>;
  if (!stats) return <div className="p-8">Error loading dashboard</div>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-gray-500 mt-1">Real-time overview of shift coverage and staff availability</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={downloadExcel} className="bg-green-600 hover:bg-green-700 shadow-sm">
            <Download size={16} className="mr-2" />
            Export Excel
          </Button>
          <Button onClick={downloadJSON} variant="outline" className="shadow-sm">
            <Download size={16} className="mr-2" />
            Export JSON
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-blue-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 uppercase">Total Staff</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
                <Users className="text-blue-500" size={24} />
                <div className="text-3xl font-bold text-gray-800">{stats.totalUsers}</div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Registered users</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-indigo-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 uppercase">Total Shifts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
                <Calendar className="text-indigo-500" size={24} />
                <div className="text-3xl font-bold text-gray-800">{stats.totalShifts}</div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Slots filled</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 uppercase">Critical Gaps</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
                <AlertTriangle className="text-red-500" size={24} />
                <div className="text-3xl font-bold text-gray-800">{criticalGaps.length}</div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Shifts needing support</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Daily Coverage Chart */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle>Daily Coverage</CardTitle>
            <CardDescription>Number of staff per shift type over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chartDataDaily} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => format(parseISO(value), 'MMM d')}
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis 
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={false}
                    tickLine={false}
                />
                <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(label) => format(parseISO(label), 'EEEE, MMMM d')}
                />
                <Legend iconType="circle" />
                <Bar dataKey="AM" name="AM Shift" stackId="a" fill="#3b82f6" radius={[0, 0, 4, 4]} />
                <Bar dataKey="PM" name="PM Shift" stackId="a" fill="#f97316" radius={[0, 0, 0, 0]} />
                <Bar dataKey="FULL" name="Full Day" stackId="a" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Shift Distribution & Gaps */}
        <div className="space-y-8">
            <Card className="shadow-sm">
                <CardHeader>
                    <CardTitle>Shift Type Distribution</CardTitle>
                    <CardDescription>Overall breakdown</CardDescription>
                </CardHeader>
                <CardContent className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.shiftDistribution}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {stats.shiftDistribution.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card className="shadow-sm flex-1">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertTriangle size={18} className="text-red-500" />
                        Coverage Gaps
                    </CardTitle>
                    <CardDescription>Shifts with &lt; 7 staff members</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                        {criticalGaps.length === 0 ? (
                            <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-md">
                                <CheckCircle2 size={18} />
                                <span className="text-sm font-medium">All shifts are well covered!</span>
                            </div>
                        ) : (
                            criticalGaps.slice(0, 10).map((gap, i) => (
                                <div key={i} className="flex justify-between items-center p-2 bg-red-50 rounded border border-red-100">
                                    <div className="text-sm">
                                        <span className="font-semibold text-gray-700">{format(parseISO(gap.date), 'MMM d')}</span>
                                        <span className="text-gray-500"> • {gap.shift} Shift</span>
                                    </div>
                                    <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-200 border-red-200">
                                        Only {gap.count}
                                    </Badge>
                                </div>
                            ))
                        )}
                        {criticalGaps.length > 10 && (
                            <p className="text-xs text-center text-gray-500 pt-2">
                                + {criticalGaps.length - 10} more gaps...
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
