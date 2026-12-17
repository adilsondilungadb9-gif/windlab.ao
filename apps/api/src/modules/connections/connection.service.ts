import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'

const personSelect = { id: true, username: true, profile: { select: { fullName: true, photoUrl: true, professionalArea: true } } } satisfies Prisma.UserSelect

function serializeConnection(connection: {
  id: string; status: 'PENDING' | 'ACCEPTED' | 'REJECTED'; createdAt: Date
  person: { id: string; username: string; profile: { fullName: string; photoUrl: string | null; professionalArea: string | null } | null }
}) {
  return {
    id: connection.id,
    status: connection.status,
    createdAt: connection.createdAt.toISOString(),
    person: {
      id: connection.person.id,
      username: connection.person.username,
      fullName: connection.person.profile?.fullName ?? connection.person.username,
      photoUrl: connection.person.profile?.photoUrl ?? null,
      professionalArea: connection.person.profile?.professionalArea ?? null,
    },
  }
}

export async function listConnections(userId: string) {
  const [receivedRequests, sentRequests, connectedAsSender, connectedAsReceiver] = await Promise.all([
    prisma.connection.findMany({
      where: { receiverId: userId, status: 'PENDING', sender: { isActive: true } },
      include: { sender: { select: personSelect } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
    prisma.connection.findMany({
      where: { senderId: userId, status: 'PENDING', receiver: { isActive: true } },
      include: { receiver: { select: personSelect } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
    prisma.connection.findMany({ where: { senderId: userId, status: 'ACCEPTED', receiver: { isActive: true } }, include: { receiver: { select: personSelect } } }),
    prisma.connection.findMany({ where: { receiverId: userId, status: 'ACCEPTED', sender: { isActive: true } }, include: { sender: { select: personSelect } } }),
  ])
  const connected = [
    ...connectedAsSender.map((connection) => serializeConnection({ ...connection, person: connection.receiver })),
    ...connectedAsReceiver.map((connection) => serializeConnection({ ...connection, person: connection.sender })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return {
    received: receivedRequests.map((connection) => serializeConnection({ ...connection, person: connection.sender })),
    sent: sentRequests.map((connection) => serializeConnection({ ...connection, person: connection.receiver })),
    connected,
  }
}

export async function requestConnection(userId: string, username: string) {
  const target = await prisma.user.findFirst({ where: { username, isActive: true }, select: { id: true } })
  if (!target) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Este membro não foi encontrado.')
  if (target.id === userId) throw new AppError(400, 'CANNOT_CONNECT_TO_SELF', 'Não podes enviar um pedido de ligação para ti próprio.')
  try {
    return await prisma.$transaction(async (tx) => {
      const [outgoing, incoming] = await Promise.all([
        tx.connection.findUnique({ where: { senderId_receiverId: { senderId: userId, receiverId: target.id } } }),
        tx.connection.findUnique({ where: { senderId_receiverId: { senderId: target.id, receiverId: userId } } }),
      ])
      if (incoming?.status === 'PENDING') throw new AppError(409, 'CONNECTION_REQUEST_RECEIVED', 'Este membro já te enviou um pedido. Responde na secção Ligações.')
      if (incoming?.status === 'ACCEPTED') throw new AppError(409, 'ALREADY_CONNECTED', 'Já estão ligados.')
      if (outgoing?.status === 'PENDING') throw new AppError(409, 'CONNECTION_REQUEST_PENDING', 'O teu pedido de ligação já está pendente.')
      if (outgoing?.status === 'ACCEPTED') throw new AppError(409, 'ALREADY_CONNECTED', 'Já estão ligados.')

      const connection = outgoing
        ? await tx.connection.update({ where: { id: outgoing.id }, data: { status: 'PENDING', createdAt: new Date() }, include: { receiver: { select: personSelect } } })
        : await tx.connection.create({ data: { senderId: userId, receiverId: target.id }, include: { receiver: { select: personSelect } } })
      await createNotification(tx, { userId: target.id, title: 'Pedido de ligação', body: 'Recebeste um novo pedido de ligação na WindLab.' })
      return serializeConnection({ ...connection, person: connection.receiver })
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'CONNECTION_REQUEST_PENDING', 'O teu pedido de ligação já foi enviado.')
    }
    throw error
  }
}

export async function decideConnection(userId: string, connectionId: string, status: 'ACCEPTED' | 'REJECTED') {
  return prisma.$transaction(async (tx) => {
    const connection = await tx.connection.findUnique({ where: { id: connectionId }, include: { sender: { select: personSelect }, receiver: { select: personSelect } } })
    if (!connection) throw new AppError(404, 'CONNECTION_REQUEST_NOT_FOUND', 'Este pedido de ligação não foi encontrado.')
    if (connection.receiverId !== userId) throw new AppError(403, 'CONNECTION_RECIPIENT_REQUIRED', 'Só a pessoa que recebeu o pedido pode responder.')
    if (connection.status !== 'PENDING') throw new AppError(409, 'CONNECTION_REQUEST_ALREADY_HANDLED', 'Este pedido já foi respondido.')
    const updated = await tx.connection.update({ where: { id: connectionId }, data: { status }, include: { sender: { select: personSelect }, receiver: { select: personSelect } } })
    await createNotification(tx, {
      userId: connection.senderId,
      title: status === 'ACCEPTED' ? 'Pedido de ligação aceite' : 'Pedido de ligação actualizado',
      body: status === 'ACCEPTED' ? `${connection.receiver.profile?.fullName ?? connection.receiver.username} aceitou o teu pedido de ligação.` : 'O teu pedido de ligação foi rejeitado.',
    })
    return serializeConnection({ ...updated, person: updated.sender })
  })
}

export async function removeConnection(userId: string, connectionId: string) {
  const connection = await prisma.connection.findUnique({ where: { id: connectionId } })
  if (!connection) throw new AppError(404, 'CONNECTION_NOT_FOUND', 'Esta ligação não foi encontrada.')
  if (connection.senderId !== userId && connection.receiverId !== userId) throw new AppError(403, 'CONNECTION_ACCESS_DENIED', 'Não tens acesso a esta ligação.')
  if (connection.status === 'PENDING' && connection.senderId !== userId) throw new AppError(409, 'CONNECTION_REQUEST_MUST_BE_DECIDED', 'Responde ao pedido em vez de o remover.')
  await prisma.connection.delete({ where: { id: connectionId } })
  return { connectionId, removed: true }
}
