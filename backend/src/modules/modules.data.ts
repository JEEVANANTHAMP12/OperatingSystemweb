import type { ModuleRecord } from "../common/types/entities";

const NOW = "2026-01-01T00:00:00.000Z";

export const INITIAL_MODULES: ModuleRecord[] = [
  {
    id: "mod-01-os-foundations",
    title: "OS Foundations",
    slug: "os-foundations",
    description:
      "Bootstrapping, kernel vs user space, system calls, interrupts, and how an operating system takes control of hardware.",
    order: 1,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-02-processes-and-scheduling",
    title: "Processes & Scheduling",
    slug: "processes-and-scheduling",
    description:
      "Process control blocks, context switching, threads, and CPU scheduling algorithms from CFS to real-time.",
    order: 2,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-03-memory-management",
    title: "Memory Management",
    slug: "memory-management",
    description:
      "Virtual memory, multi-level page tables, TLBs, page faults, and physical frame allocation.",
    order: 3,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-04-storage-and-filesystems",
    title: "Storage & File Systems",
    slug: "storage-and-filesystems",
    description:
      "Block devices, inodes, directories, VFS, and crash-consistent journaling file systems.",
    order: 4,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-05-concurrency",
    title: "Concurrency & Synchronization",
    slug: "concurrency",
    description:
      "Race conditions, mutexes, spinlocks, semaphores, condition variables, and deadlock prevention.",
    order: 5,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-06-networking-and-security",
    title: "Networking & Isolation",
    slug: "networking-and-security",
    description:
      "Kernel network stack, sockets, namespaces, cgroups, capabilities, and container isolation.",
    order: 6,
    created_at: NOW,
    updated_at: NOW,
  },
];
