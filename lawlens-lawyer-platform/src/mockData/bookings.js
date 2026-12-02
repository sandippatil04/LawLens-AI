// Mock consultation requests & bookings.
// Replace with GET /api/lawyer/bookings from the FastAPI backend.

export const initialRequests = [
  {
    id: 'req-1',
    clientName: 'Rajesh Iyer',
    topic: 'Property boundary dispute with neighbour',
    mode: 'video',
    requestedSlot: 'Today, 5:00 PM',
    status: 'pending',
    note: 'Have survey documents ready to share.',
  },
  {
    id: 'req-2',
    clientName: 'Simran Kaur',
    topic: 'Mutual consent divorce filing',
    mode: 'chat',
    requestedSlot: 'Tomorrow, 11:00 AM',
    status: 'pending',
  },
  {
    id: 'req-3',
    clientName: 'Devendra Kulkarni',
    topic: 'Inheritance and will drafting',
    mode: 'voice',
    requestedSlot: 'Fri, 2:00 PM',
    status: 'pending',
  },
]

export const initialBookings = [
  {
    id: 'bk-1',
    clientName: 'Anjali Deshmukh',
    topic: 'Rental agreement review',
    mode: 'chat',
    slot: 'Today, 3:00 PM',
    status: 'upcoming',
    fee: 1500,
  },
  {
    id: 'bk-2',
    clientName: 'Karan Malhotra',
    topic: 'Child custody consultation',
    mode: 'video',
    slot: 'Tomorrow, 6:30 PM',
    status: 'upcoming',
    fee: 1500,
  },
  {
    id: 'bk-3',
    clientName: 'Fatima Sheikh',
    topic: 'Property title verification',
    mode: 'voice',
    slot: 'Yesterday, 1:00 PM',
    status: 'completed',
    fee: 1500,
  },
  {
    id: 'bk-4',
    clientName: 'Nikhil Rao',
    topic: 'Divorce settlement terms',
    mode: 'chat',
    slot: '2 days ago, 4:00 PM',
    status: 'completed',
    fee: 1500,
  },
  {
    id: 'bk-5',
    clientName: 'Pooja Hegde',
    topic: 'Land ownership transfer',
    mode: 'video',
    slot: '3 days ago, 10:00 AM',
    status: 'cancelled',
    fee: 1500,
  },
]
