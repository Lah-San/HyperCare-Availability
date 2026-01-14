'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format, addDays } from 'date-fns';

const SHIFT_INFO = {
  AM: {
    label: 'AM Shift',
    time: '8:00 AM - 1:00 PM',
    color: 'bg-blue-500 text-white',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  PM: {
    label: 'PM Shift',
    time: '12:30 PM - 6:30 PM',
    color: 'bg-orange-500 text-white',
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
  },
  FULL: {
    label: 'Full Day',
    time: '8:00 AM - 4:00 PM',
    color: 'bg-green-600 text-white',
    badge: 'bg-green-100 text-green-800 border-green-300',
  },
};

const START_DATE = new Date(2026, 1, 9);
const END_DATE = new Date(2026, 2, 16);

export default function UserDetail() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUser();
  }, [params.id]);

  const fetchUser = async () => {
    try {
      const response = await fetch('/api/admin/stats'); // We can reuse stats or make a specific endpoint
      // Ideally we should have a specific endpoint /api/admin/users/[id]
      // For now, let's filter from stats to save time as requested size is small
      if (response.ok) {
        const data = await response.json();
        const foundUser = data.users.find((u: any) => u.userId === params.id);
        setUser(foundUser);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateDates = () => {
    const dates: Date[] = [];
    let currentDate = new Date(START_DATE);
    while (currentDate <= END_DATE) {
      dates.push(new Date(currentDate));
      currentDate = addDays(currentDate, 1);
    }
    return dates;
  };

  const allDates = generateDates();
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];

  allDates.forEach((date, index) => {
    currentWeek.push(date);
    if (currentWeek.length === 7 || index === allDates.length - 1) {
      weeks.push([...currentWeek]);
      currentWeek = [];
    }
  });

  if (isLoading) return <div className="p-8">Loading user details...</div>;
  if (!user) return <div className="p-8">User not found</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="mb-6">
        <Button variant="outline" onClick={() => router.back()}>
          ← Back to Dashboard
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{user.firstName} {user.lastName}</CardTitle>
          <CardDescription className="text-lg">{user.email}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Availability Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="space-y-2">
                <div className="text-sm font-semibold text-gray-600">
                  Week of {format(week[0], 'MMMM d, yyyy')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                  {week.map((date) => {
                    const dateStr = format(date, 'yyyy-MM-dd');
                    const shift = user.availability[dateStr];

                    return (
                      <div
                        key={dateStr}
                        className={`border rounded-lg p-3 bg-white ${
                            shift ? 'border-gray-300 shadow-sm' : 'border-gray-100 opacity-60'
                        }`}
                      >
                        <div className="text-center mb-2">
                          <div className="text-xs font-medium text-gray-500">{format(date, 'EEE')}</div>
                          <div className="text-lg font-bold">{format(date, 'd')}</div>
                        </div>
                        {shift && (
                          <Badge className={`w-full text-xs justify-center ${SHIFT_INFO[shift as keyof typeof SHIFT_INFO].badge} border`}>
                            {SHIFT_INFO[shift as keyof typeof SHIFT_INFO].label}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
