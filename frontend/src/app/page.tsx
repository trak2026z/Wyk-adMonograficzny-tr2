'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Task = { id: string; title: string; description?: string; dueDate?: string; status: 'TODO'|'DOING'|'DONE' };

export default function Home() {
  return (
    <div className="text-4xl font-bold text-blue-600">
      Tailwind działa 🚀
    </div>
  );
}

