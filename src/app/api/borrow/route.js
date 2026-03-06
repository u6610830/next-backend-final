import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

const JWT_SECRET = process.env.JWT_SECRET;

function getUser(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) return null;

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: corsHeaders
  });
}

export async function POST(req) {

  const user = getUser(req);

  if (!user) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401, headers: corsHeaders }
    );
  }

  const data = await req.json();
  const { bookId, targetDate } = data;

  if (!bookId || !targetDate) {
    return NextResponse.json(
      { message: "Missing bookId or targetDate" },
      { status: 400, headers: corsHeaders }
    );
  }

  if (!ObjectId.isValid(bookId)) {
    return NextResponse.json(
      { message: "Invalid book id" },
      { status: 400, headers: corsHeaders }
    );
  }

  const client = await getClientPromise();
  const db = client.db("wad-01");

  const book = await db.collection("books").findOne({
    _id: new ObjectId(bookId)
  });

  if (!book || book.status === "DELETED") {
    return NextResponse.json(
      { message: "Book not available" },
      { status: 404, headers: corsHeaders }
    );
  }

  let status = "INIT";

  if (book.quantity <= 0) {
    status = "CLOSE-NO-AVAILABLE-BOOK";
  } else {
    status = "ACCEPTED";

    await db.collection("books").updateOne(
      { _id: new ObjectId(bookId) },
      { $inc: { quantity: -1 } }
    );
  }

  const borrow = {
    userId: new ObjectId(user.id),
    bookId: new ObjectId(bookId),
    createdAt: new Date(),
    targetDate: new Date(targetDate),
    status
  };

  const result = await db.collection("borrows").insertOne(borrow);

  return NextResponse.json(
    {
      message: "Borrow request created",
      status,
      id: result.insertedId
    },
    { status: 200, headers: corsHeaders }
  );
}

export async function GET(req) {

  const user = getUser(req);

  if (!user) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401, headers: corsHeaders }
    );
  }

  const client = await getClientPromise();
  const db = client.db("wad-01");

  let borrows;

  if (user.role === "ADMIN") {
    borrows = await db.collection("borrows").find({}).toArray();
  } else {
    borrows = await db.collection("borrows").find({
      userId: new ObjectId(user.id)
    }).toArray();
  }

  return NextResponse.json(
    borrows,
    { status: 200, headers: corsHeaders }
  );
}