'use client';

import { useState } from 'react';
import Login from '@/components/Login';
import AvailabilityCalendar from '@/components/AvailabilityCalendar';

export default function Home() {
  const [user, setUser] = useState<{
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    availability: any;
    isFirstLogin: boolean;
  } | null>(null);

  const handleLogin = (
    userId: string,
    email: string,
    firstName: string,
    lastName: string,
    availability: any,
    isNewUser: boolean
  ) => {
    setUser({ userId, email, firstName, lastName, availability, isFirstLogin: isNewUser });
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <AvailabilityCalendar
      userId={user.userId}
      email={user.email}
      firstName={user.firstName}
      lastName={user.lastName}
      initialAvailability={user.availability}
      isFirstLogin={user.isFirstLogin}
      onLogout={handleLogout}
    />
  );
}
