'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format, addDays } from 'date-fns';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

interface AvailabilityCalendarProps {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  initialAvailability: Availability;
  isFirstLogin: boolean;
  onLogout: () => void;
}

type ShiftType = 'AM' | 'PM' | 'FULL' | null;

interface Availability {
  [date: string]: ShiftType;
}

const SHIFT_INFO = {
  AM: {
    label: 'AM Shift',
    time: '8:00 AM - 1:00 PM',
    color: 'bg-blue-500 hover:bg-blue-600 text-white',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  PM: {
    label: 'PM Shift',
    time: '12:30 PM - 6:30 PM',
    color: 'bg-orange-500 hover:bg-orange-600 text-white',
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
  },
  FULL: {
    label: 'Full Day',
    time: '8:00 AM - 4:00 PM',
    color: 'bg-green-600 hover:bg-green-700 text-white',
    badge: 'bg-green-100 text-green-800 border-green-300',
  },
};

// Date range: Feb 9 - March 16, 2026
const START_DATE = new Date(2026, 1, 9); // Feb 9, 2026
const END_DATE = new Date(2026, 2, 16); // March 16, 2026

export default function AvailabilityCalendar({
  userId,
  email,
  firstName,
  lastName,
  initialAvailability,
  isFirstLogin,
  onLogout,
}: AvailabilityCalendarProps) {
  const [availability, setAvailability] = useState<Availability>(initialAvailability);
  const [shiftCounts, setShiftCounts] = useState<Record<string, { AM: number; PM: number; FULL: number }>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchShiftCounts();
    // Refresh counts every minute to keep data relatively fresh
    const interval = setInterval(fetchShiftCounts, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isFirstLogin) {
      // Start the product tour for first-time users
      const driverObj = driver({
        showProgress: true,
        steps: [
          {
            element: '#welcome-header',
            popover: {
              title: 'Welcome to HyperCare! 👋',
              description: 'Let\'s take a quick tour to show you how easy it is to manage your availability.',
              side: 'bottom',
              align: 'start',
            },
          },
          {
            element: '#shift-legend',
            popover: {
              title: 'Shift Types 📅',
              description: 'There are three types of shifts you can choose from: AM (morning), PM (afternoon), or Full Day.',
              side: 'bottom',
              align: 'start',
            },
          },
          {
            element: '#smart-info',
            popover: {
              title: 'Smart Availability 🧠',
              description: 'We help you choose! \n\n🔴 **Needed**: Use these to help the team where we are short-staffed.\n🔒 **Full**: Shifts with enough staff will be hidden automatically.',
              side: 'bottom',
              align: 'start',
            },
          },
          {
            element: '#calendar-section',
            popover: {
              title: 'Your Calendar 🗓️',
              description: 'This shows all available dates from February 9 to March 16, 2026. Each week is displayed separately.',
              side: 'top',
              align: 'start',
            },
          },
          {
            element: '.date-card',
            popover: {
              title: 'Select Your Shifts ✨',
              description: 'Simply click on AM, PM, or FULL for any day to set your availability. Click again to remove it. It\'s that simple!',
              side: 'top',
              align: 'start',
            },
          },
          {
            popover: {
              title: 'You\'re All Set! 🎉',
              description: 'Start selecting your shifts now. Your changes are saved automatically. You can come back anytime to update your availability!',
            },
          },
        ],
      });

      driverObj.drive();
    }
  }, [isFirstLogin]);

  const fetchShiftCounts = async () => {
    try {
      const response = await fetch('/api/shift-counts');
      if (response.ok) {
        const data = await response.json();
        setShiftCounts(data);
      }
    } catch (error) {
      console.error('Error fetching shift counts:', error);
    }
  };

  const saveAvailability = async (newAvailability: Availability) => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          availability: newAvailability,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save');
      }

      setAvailability(newAvailability);
      // Refresh counts after saving to reflect own changes
      fetchShiftCounts();
    } catch (error) {
      console.error('Error saving availability:', error);
      alert('Failed to save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleShift = (date: Date, shift: ShiftType) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const newAvailability = { ...availability };
    
    if (newAvailability[dateStr] === shift) {
      delete newAvailability[dateStr];
    } else {
      newAvailability[dateStr] = shift!;
    }
    
    saveAvailability(newAvailability);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card className="shadow-lg" id="welcome-header">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                  Welcome, {firstName} {lastName}!
                </CardTitle>
                <CardDescription className="text-base mt-2">
                  Select your availability from February 9 to March 16, 2026
                </CardDescription>
              </div>
              <Button variant="outline" onClick={onLogout}>
                Logout
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* Shift Legend */}
        <Card className="shadow-lg" id="shift-legend">
          <CardHeader>
            <CardTitle className="text-xl">Shift Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(SHIFT_INFO).map(([key, info]) => (
                <div key={key} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`w-6 h-6 rounded ${info.color.split(' ')[0]}`} />
                  <div>
                    <div className="font-semibold">{info.label}</div>
                    <div className="text-sm text-gray-600">{info.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Smart Availability Info */}
        <div className="flex gap-4 flex-wrap" id="smart-info">
     <Badge variant="outline" className="bg-white border-red-200 text-red-600 px-3 py-1">
                 🔴 Needed: Shifts with &lt; 7 staff
             </Badge>
             <Badge variant="outline" className="bg-white border-gray-200 text-gray-500 px-3 py-1">
                 🔒 Full: Shifts with ≥ 10 staff (Hidden)
             </Badge>
        </div>

        {/* Calendar */}
        <Card className="shadow-lg" id="calendar-section">
          <CardHeader>
            <CardTitle className="text-xl">Your Availability Calendar</CardTitle>
            <CardDescription>
              Click on AM, PM, or FULL for each day to set your shift
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="space-y-2">
                  <div className="text-sm font-semibold text-gray-600">
                    Week of {format(week[0], 'MMMM d, yyyy')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                    {week.map((date, dateIndex) => {
                      const dateStr = format(date, 'yyyy-MM-dd');
                      const shift = availability[dateStr];
                      const dayCounts = shiftCounts[dateStr] || { AM: 0, PM: 0, FULL: 0 };

                      return (
                        <div
                          key={dateStr}
                          className={`date-card border-2 rounded-lg p-4 transition-all ${
                            weekIndex === 0 && dateIndex === 0 ? 'ring-2 ring-blue-400' : ''
                          } border-gray-200 hover:shadow-md bg-white`}
                        >
                          <div className="text-center mb-3">
                            <div className="text-xs font-medium text-gray-600">
                              {format(date, 'EEE')}
                            </div>
                            <div className="text-2xl font-bold">{format(date, 'd')}</div>
                            <div className="text-xs text-gray-500">{format(date, 'MMM')}</div>
                          </div>
                          
                          {shift && (
                            <div className="mb-2">
                              <Badge className={`w-full text-xs justify-center ${SHIFT_INFO[shift].badge} border`}>
                                {SHIFT_INFO[shift].label}
                              </Badge>
                            </div>
                          )}

                          <div className="flex flex-col gap-1.5">
                            {Object.entries(SHIFT_INFO).map(([key, info]) => {
                                const count = dayCounts[key as keyof typeof dayCounts] || 0;
                                const isFull = count >= 10;
                                const isNeeded = count < 7;
                                const isSelected = shift === key;

                                // Hide if full AND not currently selected by this user
                                if (isFull && !isSelected) {
                                    return (
                                        <div key={key} className="text-xs text-center text-gray-400 py-2 border border-dashed border-gray-200 rounded-md select-none bg-gray-50">
                                            Unavailable
                                        </div>
                                    );
                                }

                                return (
                                    <button
                                        key={key}
                                        onClick={() => toggleShift(date, key as ShiftType)}
                                        className={`relative text-xs py-2 px-3 rounded-md transition-all font-medium border ${
                                        isSelected
                                            ? `${info.color} border-transparent`
                                            : `bg-white hover:bg-gray-50 text-gray-700 ${isNeeded ? 'border-red-300 ring-1 ring-red-100' : 'border-gray-200'}`
                                        }`}
                                        disabled={isSaving}
                                    >
                                        {key}
                                        {!isSelected && isNeeded && (
                                            <span className="absolute -top-1 -right-1 block w-2 h-2 bg-red-500 rounded-full animate-pulse" title="High Priority" />
                                        )}
                                    </button>
                                );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {isSaving && (
          <div className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
            Saving...
          </div>
        )}
      </div>
    </div>
  );
}
